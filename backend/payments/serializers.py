from rest_framework import serializers

from .models import Payment


class AdminPaymentSerializer(serializers.ModelSerializer):
    """Detailed payment serializer for the administrator dashboard."""

    order_id = serializers.IntegerField(source='order.id', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    customer_email = serializers.CharField(source='order.user.email', read_only=True)
    method_display = serializers.CharField(source='get_method_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id',
            'order_id',
            'order_number',
            'customer_email',
            'method',
            'method_display',
            'status',
            'status_display',
            'amount',
            'currency',
            'transaction_id',
            'razorpay_order_id',
            'razorpay_payment_id',
            'failure_reason',
            'paid_at',
            'created_at',
        ]
        read_only_fields = fields


class RazorpayOrderCreateSerializer(serializers.Serializer):
    """Validates request to generate or retrieve a Razorpay order for a ShopSphere order."""

    order_id = serializers.IntegerField(min_value=1)


class RazorpayVerifySerializer(serializers.Serializer):
    """Validates Razorpay checkout callback payload for server-side HMAC verification."""

    order_id = serializers.IntegerField(min_value=1)
    razorpay_order_id = serializers.CharField(max_length=120)
    razorpay_payment_id = serializers.CharField(max_length=120)
    razorpay_signature = serializers.CharField(max_length=255)


class RazorpayFailureSerializer(serializers.Serializer):
    """Validates failure or user-cancellation feedback from Razorpay Checkout."""

    order_id = serializers.IntegerField(min_value=1)
    razorpay_order_id = serializers.CharField(max_length=120, required=False, allow_blank=True)
    reason = serializers.CharField(required=False, allow_blank=True, default='')
    code = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    cancelled = serializers.BooleanField(required=False, default=False)
