from django.db import transaction
from django.db.models import Count
from rest_framework import filters, generics, permissions, status
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.tokens import RefreshToken

from config.permissions import IsAdminRole

from .models import Address, User
from .serializers import (
    AddressSerializer,
    ChangePasswordSerializer,
    LoginSerializer,
    LogoutSerializer,
    RegisterSerializer,
    UserSerializer,
)


def _issue_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
    }


class RegisterView(APIView):
    """POST /api/accounts/register/ — Register a new customer and return JWT tokens."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        tokens = _issue_tokens(user)
        return Response(
            {
                'user': UserSerializer(user, context={'request': request}).data,
                'access': tokens['access'],
                'refresh': tokens['refresh'],
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    """POST /api/accounts/login/ — Authenticate by email/username and return JWT tokens."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            errors = serializer.errors
            if 'detail' in errors:
                raise AuthenticationFailed(errors['detail'][0])
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        user = serializer.validated_data['user']
        return Response(
            {
                'user': UserSerializer(user, context={'request': request}).data,
                'access': serializer.validated_data['access'],
                'refresh': serializer.validated_data['refresh'],
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    """POST /api/accounts/logout/ — Blacklist the provided JWT refresh token."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            token = RefreshToken(serializer.validated_data['refresh'])
            token.blacklist()
        except TokenError:
            return Response(
                {'detail': 'Invalid or already expired refresh token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {'detail': 'Successfully logged out.'},
            status=status.HTTP_200_OK,
        )


class ProfileView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/accounts/profile/ — Retrieve or update authenticated user's profile."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    """
    POST /api/accounts/change-password/ — Update password securely, revoke all old
    refresh tokens, and return a fresh JWT token pair.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password', 'updated_at'])

        for outstanding in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=outstanding)

        tokens = _issue_tokens(user)
        return Response(
            {
                'detail': 'Password updated successfully.',
                'access': tokens['access'],
                'refresh': tokens['refresh'],
            },
            status=status.HTTP_200_OK,
        )


class AdminUserListView(generics.ListAPIView):
    """GET /api/accounts/admin/users/ — Administrator-only searchable user listing."""

    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['username', 'email', 'first_name', 'last_name']
    ordering_fields = ['date_joined', 'username', 'email']
    ordering = ['-date_joined']

    def get_queryset(self):
        qs = User.objects.annotate(order_count=Count('orders', distinct=True))
        role = self.request.query_params.get('role')
        if role in (User.Role.CUSTOMER, User.Role.ADMIN):
            qs = qs.filter(role=role)
        return qs


class AdminUserUpdateView(APIView):
    """PATCH /api/accounts/admin/users/{id}/ — Activate/deactivate a customer account."""

    permission_classes = [IsAdminRole]

    def patch(self, request, pk):
        from django.shortcuts import get_object_or_404
        target = get_object_or_404(User, pk=pk)
        if target.pk == request.user.pk and request.data.get('is_active') is False:
            return Response(
                {'detail': 'You cannot deactivate your own administrator account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if 'is_active' in request.data:
            target.is_active = bool(request.data['is_active'])
            target.save(update_fields=['is_active', 'updated_at'])
        return Response(UserSerializer(target, context={'request': request}).data)


class AddressListCreateView(generics.ListCreateAPIView):
    """
    GET /api/accounts/addresses/ — List authenticated user's saved addresses.
    POST /api/accounts/addresses/ — Create a saved address (atomic default swapping).
    """

    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user).order_by('-is_default', '-updated_at')

    def perform_create(self, serializer):
        with transaction.atomic():
            address_type = serializer.validated_data.get(
                'address_type',
                Address.AddressType.SHIPPING,
            )
            is_default = serializer.validated_data.get('is_default', False)
            # First address of this type automatically becomes default
            if not is_default and not Address.objects.filter(
                user=self.request.user, address_type=address_type
            ).exists():
                is_default = True
            if is_default:
                Address.objects.filter(
                    user=self.request.user,
                    address_type=address_type,
                    is_default=True,
                ).update(is_default=False)
            serializer.save(user=self.request.user, is_default=is_default)


class AddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/accounts/addresses/{id}/ — Manage own saved address."""

    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_update(self, serializer):
        with transaction.atomic():
            address = self.get_object()
            address_type = serializer.validated_data.get('address_type', address.address_type)
            is_default = serializer.validated_data.get('is_default', address.is_default)
            if is_default:
                Address.objects.filter(
                    user=self.request.user,
                    address_type=address_type,
                    is_default=True,
                ).exclude(pk=address.pk).update(is_default=False)
            serializer.save()
