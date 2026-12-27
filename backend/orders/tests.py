from decimal import Decimal

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import Address, User
from cart.models import Cart, CartItem
from products.models import Category, Product


@override_settings(ALLOWED_HOSTS=['localhost', '127.0.0.1', 'testserver'])
class OrderAndInventoryTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username='admin_o', email='admin_o@test.com', password='Password!123'
        )
        self.alice = User.objects.create_user(
            username='alice_o', email='alice_o@test.com', password='Password!123'
        )
        self.bob = User.objects.create_user(
            username='bob_o', email='bob_o@test.com', password='Password!123'
        )
        self.addr = Address.objects.create(
            user=self.alice,
            full_name='Alice',
            phone_number='+1 555-0100',
            address_line1='10 St',
            city='NY',
            state='NY',
            postal_code='10001',
        )
        cat = Category.objects.create(name='Order Cat')
        self.product = Product.objects.create(
            category=cat,
            name='Limited Item',
            sku='LIM-O1',
            price=Decimal('100.00'),
            discount_price=Decimal('80.00'),
            stock_quantity=3,
        )

    def _login(self, username):
        return self.client.post(
            '/api/auth/token/', {'username': username, 'password': 'Password!123'}, format='json'
        ).data['access']

    def test_atomic_checkout_tampered_price_snapshot_and_cancel_restock(self):
        alice_tok = self._login('alice_o')
        bob_tok = self._login('bob_o')
        adm_tok = self._login('admin_o')

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {alice_tok}')
        self.client.post('/api/cart/add/', {'product_id': self.product.id, 'quantity': 2}, format='json')

        res = self.client.post(
            '/api/orders/create/',
            {
                'shipping_address_id': self.addr.id,
                'payment_method': 'cod',
                'total_amount': '0.01',
                'price': '0.01',
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        oid = res.data['id']
        self.assertEqual(res.data['status'], 'pending')
        self.assertEqual(res.data['total_amount'], '160.00')
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 1)

        # Immutable price snapshot after catalog price drops
        self.product.discount_price = Decimal('50.00')
        self.product.save()
        self.assertEqual(
            self.client.get(f'/api/orders/{oid}/').data['items'][0]['unit_price'],
            '80.00',
        )

        # Cross-user blocked
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {bob_tok}')
        self.assertEqual(self.client.get(f'/api/orders/{oid}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.post(f'/api/orders/{oid}/cancel/').status_code, status.HTTP_403_FORBIDDEN)

        # Insufficient stock does not go negative and preserves Bob's cart
        bob_cart, _ = Cart.objects.get_or_create(user=self.bob)
        CartItem.objects.create(cart=bob_cart, product=self.product, quantity=2)
        insuff = self.client.post('/api/orders/create/', {'payment_method': 'cod'}, format='json')
        self.assertEqual(insuff.status_code, status.HTTP_400_BAD_REQUEST)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 1)
        self.assertEqual(CartItem.objects.filter(cart=bob_cart).count(), 1)

        # Cancellation restores stock
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {alice_tok}')
        canc = self.client.post(f'/api/orders/{oid}/cancel/')
        self.assertEqual(canc.status_code, status.HTTP_200_OK)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 3)

        # Admin invalid transition rejected
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {adm_tok}')
        self.assertEqual(
            self.client.patch(f'/api/orders/{oid}/status/', {'status': 'delivered'}, format='json').status_code,
            status.HTTP_400_BAD_REQUEST,
        )
