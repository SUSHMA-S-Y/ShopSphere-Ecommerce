from decimal import Decimal

from django.db import IntegrityError, transaction
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from orders.models import Order, OrderItem
from products.models import Category, Product

from .models import Review


@override_settings(ALLOWED_HOSTS=['localhost', '127.0.0.1', 'testserver'])
class ReviewTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username='admin_r', email='admin_r@test.com', password='Password!123'
        )
        self.user = User.objects.create_user(
            username='rev_u', email='rev_u@test.com', password='Password!123'
        )
        cat = Category.objects.create(name='Rev Cat')
        self.product = Product.objects.create(
            category=cat, name='Rev Item', sku='REV-1', price=Decimal('50.00'), stock_quantity=5
        )
        order = Order.objects.create(
            user=self.user,
            status=Order.Status.DELIVERED,
            subtotal=Decimal('50.00'),
            total_amount=Decimal('50.00'),
        )
        OrderItem.objects.create(
            order=order,
            product=self.product,
            product_name=self.product.name,
            unit_price=Decimal('50.00'),
            quantity=1,
            subtotal=Decimal('50.00'),
        )

    def _login(self, username):
        return self.client.post(
            '/api/auth/token/', {'username': username, 'password': 'Password!123'}, format='json'
        ).data['access']

    def test_rating_db_constraint(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Review.objects.create(user=self.user, product=self.product, rating=6)

    def test_verified_purchase_duplicate_guard_and_admin_delete(self):
        tok = self._login('rev_u')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {tok}')

        r1 = self.client.post(
            '/api/reviews/',
            {'product_id': self.product.id, 'rating': 5, 'title': 'Great'},
            format='json',
        )
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        self.assertTrue(r1.data['is_verified_purchase'])
        rev_id = r1.data['id']

        r_dup = self.client.post(
            '/api/reviews/',
            {'product_id': self.product.id, 'rating': 4},
            format='json',
        )
        self.assertEqual(r_dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Public listing
        self.client.credentials()
        r_list = self.client.get(f'/api/products/{self.product.id}/reviews/')
        self.assertEqual(r_list.status_code, status.HTTP_200_OK)
        self.assertEqual(r_list.data['count'], 1)

        # Admin delete
        adm_tok = self._login('admin_r')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {adm_tok}')
        self.assertEqual(
            self.client.delete(f'/api/reviews/admin/{rev_id}/').status_code,
            status.HTTP_204_NO_CONTENT,
        )
