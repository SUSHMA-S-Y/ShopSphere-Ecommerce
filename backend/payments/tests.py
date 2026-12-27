import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from orders.models import Order
from products.models import Category, Product

from .models import Payment


@override_settings(ALLOWED_HOSTS=['localhost', '127.0.0.1', 'testserver'])
class RazorpayPaymentTests(APITestCase):
    TEST_KEY_ID = 'rzp_test_UNITTEST123'
    TEST_KEY_SECRET = 'unit_test_secret_abc'
    TEST_WEBHOOK_SECRET = 'unit_test_webhook_xyz'

    def setUp(self):
        self.user = User.objects.create_user(
            username='payuser', email='payuser@test.com', password='Password!123'
        )
        cat = Category.objects.create(name='Pay Cat')
        self.product = Product.objects.create(
            category=cat, name='Pay Item', sku='PAY-1', price=Decimal('100.00'), stock_quantity=5
        )
        tok = self.client.post(
            '/api/auth/token/', {'username': 'payuser', 'password': 'Password!123'}, format='json'
        ).data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {tok}')
        self.client.post('/api/cart/add/', {'product_id': self.product.id, 'quantity': 1}, format='json')
        self.order_id = self.client.post(
            '/api/orders/create/', {'payment_method': 'card'}, format='json'
        ).data['id']

    @override_settings(RAZORPAY_KEY_ID='', RAZORPAY_KEY_SECRET='')
    def test_missing_keys_return_503_and_order_stays_pending(self):
        res = self.client.post('/api/payments/create-order/', {'order_id': self.order_id}, format='json')
        self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(Order.objects.get(pk=self.order_id).status, Order.Status.PENDING)

    @override_settings(
        RAZORPAY_KEY_ID=TEST_KEY_ID,
        RAZORPAY_KEY_SECRET=TEST_KEY_SECRET,
        RAZORPAY_WEBHOOK_SECRET=TEST_WEBHOOK_SECRET,
    )
    def test_signature_verification_idempotency_and_webhook(self):
        mock_client = MagicMock()
        mock_client.order.create.return_value = {'id': 'order_UNIT_1', 'status': 'created'}

        with patch('payments.views._get_razorpay_client', return_value=mock_client):
            r_create = self.client.post(
                '/api/payments/create-order/', {'order_id': self.order_id}, format='json'
            )
            self.assertEqual(r_create.status_code, status.HTTP_200_OK)
            self.assertNotIn(self.TEST_KEY_SECRET, json.dumps(r_create.data))

        # Invalid signature rejected
        r_bad = self.client.post(
            '/api/payments/verify/',
            {
                'order_id': self.order_id,
                'razorpay_order_id': 'order_UNIT_1',
                'razorpay_payment_id': 'pay_UNIT_1',
                'razorpay_signature': 'bad_sig',
            },
            format='json',
        )
        self.assertEqual(r_bad.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Order.objects.get(pk=self.order_id).status, Order.Status.PENDING)

        # Valid HMAC signature confirms order
        valid_sig = hmac.new(
            self.TEST_KEY_SECRET.encode(),
            b'order_UNIT_1|pay_UNIT_1',
            hashlib.sha256,
        ).hexdigest()
        r_ok = self.client.post(
            '/api/payments/verify/',
            {
                'order_id': self.order_id,
                'razorpay_order_id': 'order_UNIT_1',
                'razorpay_payment_id': 'pay_UNIT_1',
                'razorpay_signature': valid_sig,
            },
            format='json',
        )
        self.assertEqual(r_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(Order.objects.get(pk=self.order_id).status, Order.Status.CONFIRMED)

        # Duplicate verify idempotent
        r_dup = self.client.post(
            '/api/payments/verify/',
            {
                'order_id': self.order_id,
                'razorpay_order_id': 'order_UNIT_1',
                'razorpay_payment_id': 'pay_UNIT_1',
                'razorpay_signature': valid_sig,
            },
            format='json',
        )
        self.assertEqual(r_dup.status_code, status.HTTP_200_OK)

        # Webhook verification & invalid signature blocked
        self.client.credentials()
        body = json.dumps({
            'event': 'payment.failed',
            'payload': {'payment': {'entity': {'id': 'pay_UNIT_1', 'order_id': 'order_UNIT_1'}}},
        }).encode()
        self.assertEqual(
            self.client.post(
                '/api/payments/webhook/',
                data=body,
                content_type='application/json',
                HTTP_X_RAZORPAY_SIGNATURE='wrong',
            ).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        wh_sig = hmac.new(self.TEST_WEBHOOK_SECRET.encode(), body, hashlib.sha256).hexdigest()
        self.assertEqual(
            self.client.post(
                '/api/payments/webhook/',
                data=body,
                content_type='application/json',
                HTTP_X_RAZORPAY_SIGNATURE=wh_sig,
            ).status_code,
            status.HTTP_200_OK,
        )
        # Completed payment must NOT be downgraded by late payment.failed webhook
        self.assertEqual(
            Payment.objects.get(razorpay_order_id='order_UNIT_1').status,
            Payment.Status.COMPLETED,
        )
