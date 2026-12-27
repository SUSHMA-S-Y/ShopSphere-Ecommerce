from django.contrib import admin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    autocomplete_fields = ('product',)
    readonly_fields = ('subtotal', 'created_at', 'updated_at')


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        'order_number',
        'user',
        'status',
        'subtotal',
        'discount_total',
        'shipping_fee',
        'total_amount',
        'created_at',
    )
    list_filter = ('status', 'created_at')
    search_fields = ('order_number', 'user__email', 'user__username')
    readonly_fields = ('order_number', 'created_at', 'updated_at')
    autocomplete_fields = ('user', 'shipping_address')
    inlines = (OrderItemInline,)


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = ('order', 'product_name', 'unit_price', 'quantity', 'subtotal', 'created_at')
    search_fields = ('order__order_number', 'product_name', 'product__name')
    readonly_fields = ('subtotal', 'created_at', 'updated_at')
    autocomplete_fields = ('order', 'product')
