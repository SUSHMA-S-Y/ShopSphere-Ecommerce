from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from rest_framework import filters, generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from cart.models import Cart
from config.permissions import IsAdminRole, IsOwnerOrAdmin
from payments.models import Payment
from products.models import Product

from .models import Order, OrderItem
from .serializers import (
    CANCELLABLE_STATUSES,
    OrderCreateSerializer,
    OrderSerializer,
    OrderStatusUpdateSerializer,
)

FREE_SHIPPING_THRESHOLD = Decimal('49.00')
FLAT_SHIPPING_FEE = Decimal('9.99')


class OrderCreateView(APIView):
    """
    POST /api/orders/create/ — Atomically create an order from the authenticated user's cart.
    - Never trusts frontend prices/totals; recalculates everything from DB product prices.
    - Locks product rows via select_for_update() to guarantee stock never drops below zero.
    - Stores immutable product price/name and shipping address snapshots.
    - Clears cart only after order, items, payment, and stock updates all succeed.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        shipping_address = serializer.validated_data.get('shipping_address_id')
        payment_method = serializer.validated_data.get('payment_method', Payment.Method.COD)
        notes = serializer.validated_data.get('notes', '')

        with transaction.atomic():
            cart = (
                Cart.objects.select_for_update()
                .filter(user=request.user)
                .prefetch_related('items__product')
                .first()
            )
            if cart is None or not cart.items.exists():
                raise ValidationError({'cart': 'Your cart is empty.'})

            cart_items = list(cart.items.all())
            product_ids = [item.product_id for item in cart_items]
            locked_products = {
                p.id: p
                for p in Product.objects.select_for_update().filter(id__in=product_ids)
            }

            subtotal = Decimal('0.00')
            discount_total = Decimal('0.00')

            for item in cart_items:
                product = locked_products[item.product_id]
                if not product.is_available:
                    raise ValidationError({
                        'cart': f'{product.name} is no longer available.',
                    })
                if item.quantity <= 0:
                    raise ValidationError({
                        'cart': f'Invalid quantity for {product.name}.',
                    })
                if item.quantity > product.stock_quantity:
                    raise ValidationError({
                        'cart': (
                            f'Insufficient stock for {product.name}. '
                            f'Available: {product.stock_quantity}, requested: {item.quantity}.'
                        ),
                    })
                line_original = product.price * item.quantity
                line_final = product.final_price * item.quantity
                subtotal += line_original
                discount_total += line_original - line_final

            effective_subtotal = subtotal - discount_total
            shipping_fee = (
                Decimal('0.00')
                if effective_subtotal >= FREE_SHIPPING_THRESHOLD
                else FLAT_SHIPPING_FEE
            )
            total_amount = effective_subtotal + shipping_fee

            # All orders start PENDING. Online orders move to CONFIRMED ONLY after
            # server-side Razorpay signature or webhook verification.
            order = Order.objects.create(
                user=request.user,
                shipping_address=shipping_address,
                shipping_address_snapshot=(
                    shipping_address.to_snapshot() if shipping_address else {}
                ),
                status=Order.Status.PENDING,
                subtotal=subtotal,
                discount_total=discount_total,
                shipping_fee=shipping_fee,
                total_amount=total_amount,
                notes=notes,
            )

            order_items = []
            for item in cart_items:
                product = locked_products[item.product_id]
                unit_price = product.final_price
                order_items.append(
                    OrderItem(
                        order=order,
                        product=product,
                        product_name=product.name,
                        unit_price=unit_price,
                        quantity=item.quantity,
                        subtotal=unit_price * item.quantity,
                    )
                )
                # Guarded atomic stock decrement ensuring stock never becomes negative
                updated = Product.objects.filter(
                    pk=product.pk,
                    stock_quantity__gte=item.quantity,
                ).update(stock_quantity=F('stock_quantity') - item.quantity)
                if updated == 0:
                    raise ValidationError({
                        'cart': f'Insufficient stock for {product.name}. Please refresh your cart.',
                    })

            OrderItem.objects.bulk_create(order_items)

            # Create Payment record in PENDING status; online payments verify via Razorpay
            Payment.objects.create(
                order=order,
                method=payment_method,
                status=Payment.Status.PENDING,
                amount=total_amount,
                currency=settings.RAZORPAY_CURRENCY.upper(),
            )

            # Clear cart ONLY after all order, item, payment, and stock writes succeed
            cart.items.all().delete()

        order = Order.objects.prefetch_related('items__product', 'payments').get(pk=order.pk)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderListView(generics.ListAPIView):
    """GET /api/orders/ — List customer's own orders (admins see all, searchable & filterable)."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['order_number', 'user__email', 'user__username']
    ordering_fields = ['created_at', 'total_amount', 'status']
    ordering = ['-created_at']

    def get_queryset(self):
        queryset = (
            Order.objects.select_related('user')
            .prefetch_related('items__product', 'payments')
        )
        if not (self.request.user.is_staff or getattr(self.request.user, 'role', None) == 'admin'):
            queryset = queryset.filter(user=self.request.user)
        status_param = self.request.query_params.get('status')
        if status_param:
            queryset = queryset.filter(status=status_param)
        return queryset


class OrderDetailView(generics.RetrieveAPIView):
    """GET /api/orders/{id}/ — Retrieve a single order owned by the user (or admin)."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    queryset = Order.objects.prefetch_related('items__product', 'payments')


class OrderCancelView(APIView):
    """
    POST /api/orders/{id}/cancel/ — Cancel a pending or confirmed order.
    Restores product inventory atomically and updates payment status.
    """

    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def post(self, request, pk):
        with transaction.atomic():
            order = get_object_or_404(
                Order.objects.select_for_update().prefetch_related('items', 'payments'),
                pk=pk,
            )
            self.check_object_permissions(request, order)

            if order.status not in CANCELLABLE_STATUSES:
                raise ValidationError({
                    'status': (
                        f'Orders with status "{order.get_status_display()}" cannot be cancelled. '
                        'Only Pending or Confirmed orders are eligible.'
                    ),
                })

            for item in order.items.all():
                Product.objects.filter(pk=item.product_id).update(
                    stock_quantity=F('stock_quantity') + item.quantity
                )

            order.status = Order.Status.CANCELLED
            order.save(update_fields=['status', 'updated_at'])

            for payment in order.payments.all():
                if payment.status == Payment.Status.COMPLETED:
                    payment.status = Payment.Status.REFUNDED
                    payment.save(update_fields=['status', 'updated_at'])
                elif payment.status == Payment.Status.PENDING:
                    payment.status = Payment.Status.FAILED
                    payment.save(update_fields=['status', 'updated_at'])

        refreshed = Order.objects.prefetch_related('items__product', 'payments').get(pk=order.pk)
        return Response(OrderSerializer(refreshed).data, status=status.HTTP_200_OK)


class OrderStatusUpdateView(APIView):
    """PATCH /api/orders/{id}/status/ — Admin-only status transition endpoint."""

    permission_classes = [IsAdminRole]

    def patch(self, request, pk):
        with transaction.atomic():
            order = get_object_or_404(Order.objects.select_for_update(), pk=pk)
            serializer = OrderStatusUpdateSerializer(
                data=request.data,
                context={'order': order},
            )
            serializer.is_valid(raise_exception=True)
            next_status = serializer.validated_data['status']

            if next_status == Order.Status.CANCELLED and order.status in CANCELLABLE_STATUSES:
                for item in order.items.all():
                    Product.objects.filter(pk=item.product_id).update(
                        stock_quantity=F('stock_quantity') + item.quantity
                    )

            order.status = next_status
            order.save(update_fields=['status', 'updated_at'])

        refreshed = Order.objects.prefetch_related('items__product', 'payments').get(pk=order.pk)
        return Response(OrderSerializer(refreshed).data, status=status.HTTP_200_OK)
