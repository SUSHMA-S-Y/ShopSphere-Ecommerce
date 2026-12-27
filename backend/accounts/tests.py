from datetime import timedelta

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from .models import Address, User


@override_settings(ALLOWED_HOSTS=['localhost', '127.0.0.1', 'testserver'])
class AccountsAndAuthTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username='admin_user',
            email='admin@shopsphere.test',
            password='AdminPassword!123',
        )
        self.customer = User.objects.create_user(
            username='alice',
            email='alice@shopsphere.test',
            password='AlicePassword!123',
            first_name='Alice',
            last_name='Smith',
        )
        self.other = User.objects.create_user(
            username='bob',
            email='bob@shopsphere.test',
            password='BobPassword!123',
        )

    def _auth_client(self, username, password):
        res = self.client.post(
            '/api/accounts/login/',
            {'identifier': username, 'password': password},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        return res.data['access'], res.data['refresh']

    def test_register_hashes_password_and_forces_customer_role(self):
        res = self.client.post(
            '/api/accounts/register/',
            {
                'username': 'newuser',
                'email': 'NewUser@ShopSphere.Test',
                'first_name': 'New',
                'last_name': 'User',
                'role': 'admin',
                'password': 'StrongPassword!99',
                'password_confirm': 'StrongPassword!99',
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username='newuser')
        self.assertEqual(user.email, 'newuser@shopsphere.test')
        self.assertEqual(user.role, User.Role.CUSTOMER)
        self.assertFalse(user.is_staff)
        self.assertTrue(user.password.startswith('pbkdf2_'))
        self.assertNotIn('password', res.data['user'])

    def test_register_validation_errors(self):
        dup = self.client.post(
            '/api/accounts/register/',
            {
                'username': 'alice2',
                'email': 'alice@shopsphere.test',
                'password': 'StrongPassword!99',
                'password_confirm': 'StrongPassword!99',
            },
            format='json',
        )
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)

        mismatch = self.client.post(
            '/api/accounts/register/',
            {
                'username': 'diffpw',
                'email': 'diffpw@test.com',
                'password': 'StrongPassword!99',
                'password_confirm': 'OtherPassword!99',
            },
            format='json',
        )
        self.assertEqual(mismatch.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_by_email_and_invalid_password(self):
        ok = self.client.post(
            '/api/accounts/login/',
            {'identifier': 'ALICE@shopsphere.test', 'password': 'AlicePassword!123'},
            format='json',
        )
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertIn('access', ok.data)
        self.assertIn('refresh', ok.data)

        bad = self.client.post(
            '/api/accounts/login/',
            {'identifier': 'alice', 'password': 'WrongPassword!'},
            format='json',
        )
        self.assertEqual(bad.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_expired_access_token_rejected(self):
        expired = AccessToken.for_user(self.customer)
        expired.set_exp(lifetime=timedelta(seconds=-10))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(expired)}')
        res = self.client.get('/api/accounts/profile/')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_rotation_and_logout_blacklist(self):
        access, refresh = self._auth_client('alice', 'AlicePassword!123')
        rot = self.client.post('/api/accounts/token/refresh/', {'refresh': refresh}, format='json')
        self.assertEqual(rot.status_code, status.HTTP_200_OK)
        reused = self.client.post('/api/accounts/token/refresh/', {'refresh': refresh}, format='json')
        self.assertEqual(reused.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {rot.data["access"]}')
        out = self.client.post(
            '/api/accounts/logout/', {'refresh': rot.data['refresh']}, format='json'
        )
        self.assertEqual(out.status_code, status.HTTP_200_OK)
        after_out = self.client.post(
            '/api/accounts/token/refresh/', {'refresh': rot.data['refresh']}, format='json'
        )
        self.assertEqual(after_out.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_profile_blocks_role_escalation(self):
        access, _ = self._auth_client('alice', 'AlicePassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        res = self.client.patch(
            '/api/accounts/profile/',
            {'first_name': 'Alicia', 'role': 'admin', 'is_staff': True},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.customer.refresh_from_db()
        self.assertEqual(self.customer.first_name, 'Alicia')
        self.assertEqual(self.customer.role, User.Role.CUSTOMER)
        self.assertFalse(self.customer.is_staff)

    def test_change_password_revokes_old_refresh(self):
        access, refresh = self._auth_client('alice', 'AlicePassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        res = self.client.post(
            '/api/accounts/change-password/',
            {
                'current_password': 'AlicePassword!123',
                'new_password': 'NewStrongPassword!456',
                'confirm_password': 'NewStrongPassword!456',
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        old_ref = self.client.post(
            '/api/accounts/token/refresh/', {'refresh': refresh}, format='json'
        )
        self.assertEqual(old_ref.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_admin_user_list_rbac_and_self_lockout(self):
        self.assertEqual(
            self.client.get('/api/accounts/admin/users/').status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        cust_tok, _ = self._auth_client('alice', 'AlicePassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {cust_tok}')
        self.assertEqual(
            self.client.get('/api/accounts/admin/users/').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        adm_tok, _ = self._auth_client('admin_user', 'AdminPassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {adm_tok}')
        self.assertEqual(
            self.client.get('/api/accounts/admin/users/').status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.patch(
                f'/api/accounts/admin/users/{self.admin.id}/',
                {'is_active': False},
                format='json',
            ).status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_address_default_swap_and_ownership(self):
        alice_tok, _ = self._auth_client('alice', 'AlicePassword!123')
        bob_tok, _ = self._auth_client('bob', 'BobPassword!123')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {alice_tok}')
        r1 = self.client.post(
            '/api/accounts/addresses/',
            {
                'full_name': 'Alice',
                'phone_number': '+1 555-0100',
                'address_line1': '1 Main St',
                'city': 'NYC',
                'state': 'NY',
                'postal_code': '10001',
            },
            format='json',
        )
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        self.assertTrue(r1.data['is_default'])

        r2 = self.client.post(
            '/api/accounts/addresses/',
            {
                'full_name': 'Alice Work',
                'phone_number': '+1 555-0101',
                'address_line1': '2 Work St',
                'city': 'NYC',
                'state': 'NY',
                'postal_code': '10002',
                'is_default': True,
            },
            format='json',
        )
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)
        self.assertFalse(Address.objects.get(pk=r1.data['id']).is_default)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {bob_tok}')
        self.assertEqual(
            self.client.get(f'/api/accounts/addresses/{r2.data["id"]}/').status_code,
            status.HTTP_404_NOT_FOUND,
        )
