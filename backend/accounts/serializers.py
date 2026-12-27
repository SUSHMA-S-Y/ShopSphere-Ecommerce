from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Address, User


class AddressSerializer(serializers.ModelSerializer):
    """Serializer for creating, listing, and updating a user's saved addresses."""

    class Meta:
        model = Address
        fields = [
            'id',
            'address_type',
            'full_name',
            'phone_number',
            'address_line1',
            'address_line2',
            'city',
            'state',
            'postal_code',
            'country',
            'is_default',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class UserSerializer(serializers.ModelSerializer):
    """Safe read/update representation of a ShopSphere user (never exposes password hash)."""

    full_name = serializers.SerializerMethodField(read_only=True)
    order_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'full_name',
            'phone_number',
            'avatar',
            'role',
            'is_email_verified',
            'is_staff',
            'is_active',
            'order_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'username',
            'email',
            'role',
            'is_email_verified',
            'is_staff',
            'is_active',
            'order_count',
            'created_at',
            'updated_at',
        ]

    def get_full_name(self, obj):
        return obj.get_full_name().strip() or obj.username


class RegisterSerializer(serializers.ModelSerializer):
    """Validates and creates a new customer account with securely hashed password."""

    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
    )

    class Meta:
        model = User
        fields = [
            'username',
            'email',
            'first_name',
            'last_name',
            'phone_number',
            'password',
            'password_confirm',
        ]

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate_username(self, value):
        cleaned = value.strip()
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError('This username is already taken.')
        return cleaned

    def validate(self, attrs):
        password = attrs.get('password')
        password_confirm = attrs.get('password_confirm')

        if password != password_confirm:
            raise serializers.ValidationError({
                'password_confirm': 'Passwords do not match.',
            })

        # Run Django password strength validators against a candidate User instance
        candidate = User(
            username=attrs.get('username', ''),
            email=attrs.get('email', ''),
            first_name=attrs.get('first_name', ''),
            last_name=attrs.get('last_name', ''),
        )
        try:
            validate_password(password, user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'password': list(exc.messages)})

        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        # Always force customer role — clients cannot self-assign admin privileges
        user = User.objects.create_user(
            password=password,
            role=User.Role.CUSTOMER,
            is_staff=False,
            is_superuser=False,
            **validated_data,
        )
        return user


class LoginSerializer(serializers.Serializer):
    """Authenticates a user using either email or username plus password."""

    identifier = serializers.CharField(
        required=False,
        allow_blank=False,
        write_only=True,
        help_text='Username or email address.',
    )
    username = serializers.CharField(required=False, allow_blank=False, write_only=True)
    email = serializers.EmailField(required=False, allow_blank=False, write_only=True)
    password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'},
    )

    def validate(self, attrs):
        raw_identifier = (
            attrs.get('identifier') or attrs.get('email') or attrs.get('username') or ''
        ).strip()
        password = attrs.get('password')

        if not raw_identifier:
            raise serializers.ValidationError({
                'identifier': 'Enter your username or email address.',
            })

        # Resolve email to username cleanly without leaking existence
        username_to_auth = raw_identifier
        matched = User.objects.filter(email__iexact=raw_identifier).first()
        if matched:
            username_to_auth = matched.username

        user = authenticate(
            request=self.context.get('request'),
            username=username_to_auth,
            password=password,
        )

        if user is None:
            raise serializers.ValidationError({
                'detail': 'Invalid email/username or password.',
            })
        if not user.is_active:
            raise serializers.ValidationError({
                'detail': 'This account has been deactivated.',
            })

        refresh = RefreshToken.for_user(user)
        return {
            'user': user,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }


class LogoutSerializer(serializers.Serializer):
    """Validates and blacklists a JWT refresh token on logout."""

    refresh = serializers.CharField(required=True, write_only=True)


class ChangePasswordSerializer(serializers.Serializer):
    """Validates password rotation for an authenticated user."""

    current_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'},
    )
    new_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'},
    )
    confirm_password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'},
    )

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Current password is incorrect.')
        return value

    def validate(self, attrs):
        new_password = attrs.get('new_password')
        confirm_password = attrs.get('confirm_password')
        current_password = attrs.get('current_password')

        if new_password != confirm_password:
            raise serializers.ValidationError({
                'confirm_password': 'New passwords do not match.',
            })
        if current_password and new_password == current_password:
            raise serializers.ValidationError({
                'new_password': 'New password must be different from your current password.',
            })

        try:
            validate_password(new_password, user=self.context['request'].user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'new_password': list(exc.messages)})

        return attrs
