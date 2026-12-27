from decimal import Decimal

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from products.models import Category, Product


@override_settings(ALLOWED_HOSTS=['localhost', '127.0.0.1', 'testserver'])
class CartTests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user(
            username='alice_c', email='alice_c@test.com', password='Password!123'
        )
        self.bob = User.objects.create_user(
            username='bob_c', email='bob_c@test.com', password='Password!123'
        )
        cat = Category.objects.create(name='Cart Cat')
        self.product = Product.objects.create(
            category=cat,
            name='Speaker',
            sku='SPK-1',
            price=Decimal('100.00'),
            discount_price=Decimal('75.00'),
            stock_quantity=3,
        )

    def _login(self, username):
        return self.client.post(
            '/api/auth/token/', {'username': username, 'password': 'Password!123'}, format='json'
        ).data['access']

    def test_cart_requires_auth(self):
        self.assertEqual(self.client.get('/api/cart/').status_code, status.HTTP_401_UNAUTHORIZED)

    def test_cart_add_stock_guard_update_remove_and_isolation(self):
        alice_tok = self._login('alice_c')
        bob_tok = self._login('bob_c')

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {alice_tok}')
        r_add = self.client.post(
            '/api/cart/add/', {'product_id': self.product.id, 'quantity': 2}, format='json'
        )
        self.assertEqual(r_add.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r_add.data['subtotal'], '150.00')
        item_id = r_add.data['items'][0]['id']

        # Increment past stock rejected
        r_over = self.client.post(
            '/api/cart/add/', {'product_id': self.product.id, 'quantity': 2}, format='json'
        )
        self.assertEqual(r_over.status_code, status.HTTP_400_BAD_REQUEST)

        # Bob cannot mutate Alice's cart item
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {bob_tok}')
        self.assertEqual(
            self.client.patch(f'/api/cart/update/{item_id}/', {'quantity': 1}, format='json').status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.delete(f'/api/cart/remove/{item_id}/').status_code,
            status.HTTP_404_NOT_FOUND,
        )

        # Alice updates then removes
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {alice_tok}')
        r_upd = self.client.patch(f'/api/cart/update/{item_id}/', {'quantity': 3}, format='json')
        self.assertEqual(r_upd.status_code, status.HTTP_200_OK)
        self.assertEqual(r_upd.data['line_total'], '225.00')
        self.assertEqual(
            self.client.delete(f'/api/cart/remove/{item_id}/').status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(self.client.get('/api/cart/').data['total_items'], 0)
