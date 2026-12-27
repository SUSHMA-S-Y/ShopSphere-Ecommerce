import hashlib
import hmac
import json
from decimal import Decimal

import razorpay
from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import filters, generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from config.permissions import IsAdminRole, IsOwnerOrAdmin
from orders.models import Order
from orders.serializers import OrderSerializer

from .models import Payment
from .serializers import (
    AdminPaymentSerializer,
    RazorpayFailureSerializer,
    RazorpayOrderCreateSerializer,
    RazorpayVerifySerializer,
)


def _get_razorpay_client():
    key_id = settings.RAZORPAY_KEY_ID
    key_secret = settings.RAZORPAY_KEY_SECRET
    if not key_id or not key_secret:
        return None
    return razorpay.Client(auth=(key_id, key_secret))


def _verify_payment_signature(razorpay_order_id, razorpay_payment_id, razorpay_signature):
    """Verify Razorpay Checkout payment signature using HMAC-SHA256 in constant time."""
    secret = settings.RAZORPAY_KEY_SECRET
    if not secret:
        return False
    message = f'{razorpay_order_id}|{razorpay_payment_id}'.encode('utf-8')
    expected = hmac.new(secret.encode('utf-8'), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, razorpay_signature)


def _verify_webhook_signature(raw_body, signature_header):
    """Verify Razorpay webhook signature header against raw body using RAZORPAY_WEBHOOK_SECRET."""
    secret = settings.RAZORPAY_WEBHOOK_SECRET
    if not secret or not signature_header:
        return False
    expected = hmac.new(secret.encode('utf-8'), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header)


def _mark_payment_completed(payment, razorpay_payment_id, signature='', gateway_payload=None):
    """Idempotently mark Payment as COMPLETED and promote Order to CONFIRMED."""
    if payment.status == Payment.Status.COMPLETED:
        return False  # Already processed — safe duplicate guard

    payment.status = Payment.Status.COMPLETED
    payment.razorpay_payment_id = razorpay_payment_id or payment.razorpay_payment_id
    payment.transaction_id = razorpay_payment_id or payment.transaction_id
    if signature:
        payment.razorpay_signature = signature
    payment.failure_reason = ''
    if gateway_payload is not None:
        payment.gateway_response = gateway_payload
    if payment.paid_at is None:
        payment.paid_at = timezone.now()
    payment.save()

    order = payment.order
    if order.status == Order.Status.PENDING:
        order.status = Order.Status.CONFIRMED
        order.save(update_fields=['status', 'updated_at'])

    return True


class CreateRazorpayOrderView(APIView):
    """
    POST /api/payments/create-order/
    Creates a Razorpay test-mode order for an existing pending ShopSphere order.
    Returns only the public `key_id` — NEVER exposes `RAZORPAY_KEY_SECRET`.
    """

    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def post(self, request):
        serializer = RazorpayOrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update().prefetch_related('payments'),
                pk=serializer.validated_data['order_id'],
            )
            self.check_object_permissions(request, order)

            if order.status in (Order.Status.CANCELLED, Order.Status.REFUNDED):
                raise ValidationError({'order_id': 'Cannot pay for a cancelled or refunded order.'})

            payment = order.payments.order_by('-created_at').first()
            if payment and payment.status == Payment.Status.COMPLETED:
                raise ValidationError({'order_id': 'This order has already been paid.'})
            if payment and payment.method == Payment.Method.COD:
                raise ValidationError({'order_id': 'Cash on Delivery orders do not use Razorpay.'})

            client = _get_razorpay_client()
            if client is None:
                return Response(
                    {
                        'detail': (
                            'Razorpay test credentials are not configured on the server. '
                            'Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env, '
                            'or choose Cash on Delivery.'
                        ),
                    },
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

            amount_subunits = int((order.total_amount * Decimal('100')).to_integral_value())
            currency = (payment.currency if payment else settings.RAZORPAY_CURRENCY).upper()

            # Reuse existing unpaid Razorpay order id if still pending (idempotent retries)
            if (
                payment
                and payment.razorpay_order_id
                and payment.status == Payment.Status.PENDING
            ):
                rzp_order_id = payment.razorpay_order_id
            else:
                try:
                    rzp_order = client.order.create({
                        'amount': amount_subunits,
                        'currency': currency,
                        'receipt': order.order_number,
                        'notes': {
                            'order_id': str(order.id),
                            'order_number': order.order_number,
                        },
                    })
                except Exception as exc:
                    return Response(
                        {'detail': f'Failed to create Razorpay order: {exc}'},
                        status=status.HTTP_502_BAD_GATEWAY,
                    )

                rzp_order_id = rzp_order['id']
                if payment is None:
                    payment = Payment.objects.create(
                        order=order,
                        method=Payment.Method.CARD,
                        status=Payment.Status.PENDING,
                        amount=order.total_amount,
                        currency=currency,
                        razorpay_order_id=rzp_order_id,
                        gateway_response=rzp_order,
                    )
                else:
                    payment.razorpay_order_id = rzp_order_id
                    payment.status = Payment.Status.PENDING
                    payment.failure_reason = ''
                    payment.gateway_response = rzp_order
                    payment.save(update_fields=[
                        'razorpay_order_id',
                        'status',
                        'failure_reason',
                        'gateway_response',
                        'updated_at',
                    ])

        return Response(
            {
                'key_id': settings.RAZORPAY_KEY_ID,
                'razorpay_order_id': rzp_order_id,
                'amount': amount_subunits,
                'currency': currency,
                'order_id': order.id,
                'order_number': order.order_number,
                'prefill': {
                    'name': request.user.get_full_name().strip() or request.user.username,
                    'email': request.user.email,
                    'contact': request.user.phone_number or '',
                },
            },
            status=status.HTTP_200_OK,
        )


class VerifyRazorpayPaymentView(APIView):
    """
    POST /api/payments/verify/
    Verifies Razorpay HMAC-SHA256 signature server-side before marking Payment COMPLETED
    and Order CONFIRMED. Idempotent against duplicate verify/webhook calls.
    """

    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def post(self, request):
        serializer = RazorpayVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update(),
                pk=data['order_id'],
            )
            self.check_object_permissions(request, order)

            payment = get_object_or_404(
                Payment.objects.select_for_update(),
                order=order,
                razorpay_order_id=data['razorpay_order_id'],
            )

            # Prevent duplicate payment processing
            if payment.status == Payment.Status.COMPLETED:
                refreshed = Order.objects.prefetch_related('items__product', 'payments').get(pk=order.pk)
                return Response(
                    {
                        'detail': 'Payment already verified.',
                        'order': OrderSerializer(refreshed).data,
                    },
                    status=status.HTTP_200_OK,
                )

            if not _verify_payment_signature(
                data['razorpay_order_id'],
                data['razorpay_payment_id'],
                data['razorpay_signature'],
            ):
                payment.status = Payment.Status.FAILED
                payment.failure_reason = 'Payment signature verification failed.'
                payment.save(update_fields=['status', 'failure_reason', 'updated_at'])
                return Response(
                    {'detail': 'Invalid payment signature. Payment rejected.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            _mark_payment_completed(
                payment,
                razorpay_payment_id=data['razorpay_payment_id'],
                signature=data['razorpay_signature'],
            )

        refreshed = Order.objects.prefetch_related('items__product', 'payments').get(pk=order.pk)
        return Response(
            {
                'detail': 'Payment verified successfully.',
                'order': OrderSerializer(refreshed).data,
            },
            status=status.HTTP_200_OK,
        )


class PaymentFailedView(APIView):
    """
    POST /api/payments/failed/
    Records payment failure or user checkout cancellation without overwriting completed payments.
    """

    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def post(self, request):
        serializer = RazorpayFailureSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        with transaction.atomic():
            order = get_object_or_404(Order.objects.select_for_update(), pk=data['order_id'])
            self.check_object_permissions(request, order)

            qs = Payment.objects.select_for_update().filter(order=order)
            if data.get('razorpay_order_id'):
                qs = qs.filter(razorpay_order_id=data['razorpay_order_id'])
            payment = qs.order_by('-created_at').first()

            if payment is None:
                return Response(
                    {'detail': 'No matching payment attempt found.'},
                    status=status.HTTP_404_NOT_FOUND,
                )

            # Never downgrade an already verified/completed payment
            if payment.status == Payment.Status.COMPLETED:
                return Response(
                    {'detail': 'Payment is already completed.'},
                    status=status.HTTP_200_OK,
                )

            payment.status = (
                Payment.Status.CANCELLED if data.get('cancelled') else Payment.Status.FAILED
            )
            default_msg = (
                'Payment was cancelled by the customer.'
                if data.get('cancelled')
                else 'Payment failed at gateway.'
            )
            payment.failure_reason = data.get('reason') or default_msg
            if data.get('code'):
                payment.gateway_response = {
                    **(payment.gateway_response or {}),
                    'error_code': data['code'],
                    'error_reason': payment.failure_reason,
                }
            payment.save(update_fields=['status', 'failure_reason', 'gateway_response', 'updated_at'])

        refreshed = Order.objects.prefetch_related('items__product', 'payments').get(pk=order.pk)
        return Response(
            {
                'detail': payment.failure_reason,
                'order': OrderSerializer(refreshed).data,
            },
            status=status.HTTP_200_OK,
        )


class RazorpayWebhookView(APIView):
    """
    POST /api/payments/webhook/
    Server-to-server Razorpay webhook listener with HMAC-SHA256 raw-body verification.
    Handles `payment.captured`, `order.paid`, and `payment.failed` idempotently.
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        signature = request.headers.get('X-Razorpay-Signature', '')
        raw_body = request.body

        if not _verify_webhook_signature(raw_body, signature):
            return Response(
                {'detail': 'Invalid webhook signature.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payload = json.loads(raw_body.decode('utf-8'))
        except (ValueError, UnicodeDecodeError):
            return Response({'detail': 'Invalid JSON payload.'}, status=status.HTTP_400_BAD_REQUEST)

        event = payload.get('event', '')
        payment_entity = (
            payload.get('payload', {}).get('payment', {}).get('entity', {})
        )
        rzp_order_id = payment_entity.get('order_id') or (
            payload.get('payload', {}).get('order', {}).get('entity', {}).get('id')
        )
        rzp_payment_id = payment_entity.get('id', '')

        if not rzp_order_id:
            return Response({'detail': 'Webhook acknowledged (no order_id).'}, status=status.HTTP_200_OK)

        with transaction.atomic():
            payment = (
                Payment.objects.select_for_update()
                .select_related('order')
                .filter(razorpay_order_id=rzp_order_id)
                .first()
            )
            if payment is None:
                return Response(
                    {'detail': 'Webhook acknowledged (payment not found).'},
                    status=status.HTTP_200_OK,
                )

            if event in ('payment.captured', 'order.paid'):
                _mark_payment_completed(
                    payment,
                    razorpay_payment_id=rzp_payment_id,
                    gateway_payload=payload,
                )
            elif event == 'payment.failed':
                if payment.status != Payment.Status.COMPLETED:
                    payment.status = Payment.Status.FAILED
                    payment.failure_reason = (
                        payment_entity.get('error_description') or 'Payment failed (webhook).'
                    )
                    payment.gateway_response = payload
                    payment.save(update_fields=[
                        'status',
                        'failure_reason',
                        'gateway_response',
                        'updated_at',
                    ])

        return Response({'detail': f'Webhook event "{event}" processed.'}, status=status.HTTP_200_OK)


class AdminPaymentListView(generics.ListAPIView):
    """GET /api/payments/admin/ — Administrator-only searchable payment listing."""

    serializer_class = AdminPaymentSerializer
    permission_classes = [IsAdminRole]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = [
        'order__order_number',
        'order__user__email',
        'transaction_id',
        'razorpay_order_id',
        'razorpay_payment_id',
    ]
    ordering_fields = ['created_at', 'amount', 'status']
    ordering = ['-created_at']

    def get_queryset(self):
        qs = Payment.objects.select_related('order', 'order__user')
        status_param = self.request.query_params.get('status')
        if status_param:
            qs = qs.filter(status=status_param)
        method_param = self.request.query_params.get('method')
        if method_param:
            qs = qs.filter(method=method_param)
        return qs
