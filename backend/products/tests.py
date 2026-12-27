import io
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.test import override_settings
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User

from .models import Category, Product, Wishlist


@override_settings(ALLOWED_HOSTS=['localhost', '127.0.0.1', 'testserver'])
class ProductAndWishlistTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username='admin_p', email='admin_p@test.com', password='AdminPassword!123'
        )
        self.customer = User.objects.create_user(
            username='cust_p', email='cust_p@test.com', password='CustPassword!123'
        )
        self.elec = Category.objects.create(name='Electronics')
        self.fashion = Category.objects.create(name='Fashion')
        self.p1 = Product.objects.create(
            category=self.elec,
            name='Alpha Phone',
            brand='Alpha',
            sku='ALP-1',
            price=Decimal('500.00'),
            discount_price=Decimal('400.00'),
            stock_quantity=5,
            is_featured=True,
        )
        self.p2 = Product.objects.create(
            category=self.fashion,
            name='Cotton Jacket',
            brand='North',
            sku='NTH-1',
            price=Decimal('120.00'),
            stock_quantity=0,
        )

    def _login(self, username, password):
        res = self.client.post(
            '/api/auth/token/', {'username': username, 'password': password}, format='json'
        )
        return res.data['access']

    def test_product_model_validation_and_constraints(self):
        self.assertEqual(self.p1.slug, 'alpha-phone')
        self.assertEqual(self.p1.final_price, Decimal('400.00'))
        self.assertEqual(self.p1.discount_percentage, 20)
        self.assertFalse(self.p2.is_in_stock)

        bad = Product(
            category=self.elec,
            name='Bad',
            sku='BAD-1',
            price=Decimal('50.00'),
            discount_price=Decimal('60.00'),
        )
        with self.assertRaises(ValidationError):
            bad.full_clean()

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Product.objects.create(
                    category=self.elec,
                    name='BadDB',
                    sku='BAD-2',
                    price=Decimal('50.00'),
                    discount_price=Decimal('50.00'),
                )

    def test_public_listing_search_filter_sort_and_bad_param(self):
        self.assertEqual(self.client.get('/api/products/').data['count'], 2)
        self.assertEqual(self.client.get('/api/products/?search=phone').data['count'], 1)
        self.assertEqual(self.client.get('/api/products/?category=electronics').data['count'], 1)
        self.assertEqual(self.client.get('/api/products/?in_stock=true').data['count'], 1)
        self.assertEqual(self.client.get('/api/products/?low_stock=true').data['count'], 2)
        ordered = self.client.get('/api/products/?ordering=price').data['results']
        self.assertEqual(ordered[0]['id'], self.p2.id)
        self.assertEqual(
            self.client.get('/api/products/?min_price=invalid').status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_admin_only_product_writes_and_category_delete_guard(self):
        self.assertEqual(
            self.client.post('/api/products/', {}, format='json').status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        cust_tok = self._login('cust_p', 'CustPassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {cust_tok}')
        self.assertEqual(
            self.client.post(
                '/api/products/',
                {'name': 'X', 'sku': 'X', 'price': '10.00', 'category_id': self.elec.id},
                format='json',
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        adm_tok = self._login('admin_p', 'AdminPassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {adm_tok}')
        self.assertEqual(
            self.client.delete(f'/api/categories/{self.elec.id}/').status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_image_upload_validation(self):
        adm_tok = self._login('admin_p', 'AdminPassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {adm_tok}')

        # Reject non-image file
        fake = SimpleUploadedFile('evil.exe', b'not an image', content_type='application/octet-stream')
        r_bad = self.client.post(
            f'/api/products/{self.p1.id}/images/', {'image': fake}, format='multipart'
        )
        self.assertEqual(r_bad.status_code, status.HTTP_400_BAD_REQUEST)

        # Reject corrupted image pretending to be JPEG
        corrupt = SimpleUploadedFile('fake.jpg', b'corrupt-bytes', content_type='image/jpeg')
        r_corrupt = self.client.post(
            f'/api/products/{self.p1.id}/images/', {'image': corrupt}, format='multipart'
        )
        self.assertEqual(r_corrupt.status_code, status.HTTP_400_BAD_REQUEST)

        # Accept valid JPEG
        buf = io.BytesIO()
        Image.new('RGB', (32, 32), color=(29, 78, 216)).save(buf, format='JPEG')
        buf.seek(0)
        valid = SimpleUploadedFile('valid.jpg', buf.read(), content_type='image/jpeg')
        r_ok = self.client.post(
            f'/api/products/{self.p1.id}/images/', {'image': valid}, format='multipart'
        )
        self.assertEqual(r_ok.status_code, status.HTTP_201_CREATED)
        img_id = r_ok.data['id']
        self.assertEqual(
            self.client.delete(f'/api/products/{self.p1.id}/images/{img_id}/').status_code,
            status.HTTP_200_OK,
        )

    def test_wishlist_duplicate_prevention(self):
        cust_tok = self._login('cust_p', 'CustPassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {cust_tok}')
        r1 = self.client.post('/api/wishlist/add/', {'product_id': self.p1.id}, format='json')
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        r2 = self.client.post('/api/wishlist/add/', {'product_id': self.p1.id}, format='json')
        self.assertEqual(r2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Wishlist.objects.count(), 1)
