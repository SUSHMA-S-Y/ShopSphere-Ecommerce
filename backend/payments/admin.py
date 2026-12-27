from django.contrib import admin

from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'order',
        'method',
        'status',
        'currency',
        'amount',
        'razorpay_order_id',
        'razorpay_payment_id',
        'paid_at',
        'created_at',
    )
    list_filter = ('status', 'method', 'currency', 'created_at')
    search_fields = (
        'transaction_id',
        'razorpay_order_id',
        'razorpay_payment_id',
        'order__order_number',
        'order__user__email',
    )
    readonly_fields = (
        'razorpay_signature',
        'paid_at',
        'created_at',
        'updated_at',
    )
    autocomplete_fields = ('order',)
