from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import Address, User


class AddressInline(admin.StackedInline):
    model = Address
    extra = 0


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = (
        'username',
        'email',
        'role',
        'first_name',
        'last_name',
        'is_email_verified',
        'is_staff',
        'is_active',
        'created_at',
    )
    list_filter = ('role', 'is_email_verified', 'is_staff', 'is_superuser', 'is_active')
    search_fields = ('username', 'email', 'first_name', 'last_name', 'phone_number')
    readonly_fields = ('created_at', 'updated_at', 'last_login', 'date_joined')
    inlines = (AddressInline,)

    fieldsets = BaseUserAdmin.fieldsets + (
        (
            'ShopSphere Profile',
            {
                'fields': (
                    'role',
                    'phone_number',
                    'avatar',
                    'is_email_verified',
                    'created_at',
                    'updated_at',
                )
            },
        ),
    )

    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        (
            'ShopSphere Profile',
            {
                'fields': ('email', 'role', 'phone_number'),
            },
        ),
    )


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = (
        'full_name',
        'user',
        'address_type',
        'city',
        'state',
        'country',
        'is_default',
        'updated_at',
    )
    list_filter = ('address_type', 'is_default', 'country', 'state')
    search_fields = ('full_name', 'user__email', 'user__username', 'city', 'postal_code')
    readonly_fields = ('created_at', 'updated_at')
    autocomplete_fields = ('user',)
