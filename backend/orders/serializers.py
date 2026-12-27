from rest_framework import serializers

from accounts.models import Address
from payments.models import Payment

from .models import Order, OrderItem

CANCELLABLE_STATUSES = {Order.Status.PENDING, Order.Status.CONFIRMED}

ALLOWED_STATUS_TRANSITIONS = {
    Order.Status.PENDING: {Order.Status.CONFIRMED, Order.Status.CANCELLED},
    Order.Status.CONFIRMED: {Order.Status.PROCESSING, Order.Status.CANCELLED},
    Order.Status.PROCESSING: {Order.Status.SHIPPED},
    Order.Status.SHIPPED: {Order.Status.DELIVERED},
    Order.Status.DELIVERED: {Order.Status.REFUNDED},
    Order.Status.CANCELLED: set(),
    Order.Status.REFUNDED: set(),
}


class PaymentSummarySerializer(serializers.ModelSerializer):
    """Compact payment representation embedded in order responses."""

    method_display = serializers.CharField(source='get_method_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id',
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
        ]
        read_only_fields = fields


class OrderItemSerializer(serializers.ModelSerializer):
    """Read serializer for historical line items on an order."""

    product_id = serializers.IntegerField(source='product.id', read_only=True)
    product_slug = serializers.CharField(source='product.slug', read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            'id',
            'product_id',
            'product_slug',
            'product_name',
            'unit_price',
            'quantity',
            'subtotal',
        ]
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    """Read serializer for a customer order with line items, payment, and address snapshot."""

    items = OrderItemSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    payment = serializers.SerializerMethodField()
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id',
            'order_number',
            'status',
            'status_display',
            'can_cancel',
            'subtotal',
            'discount_total',
            'shipping_fee',
            'total_amount',
            'shipping_address_snapshot',
            'payment',
            'notes',
            'items',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields

    def get_payment(self, obj):
        latest = obj.payments.order_by('-created_at').first()
        if latest is None:
            return None
        return PaymentSummarySerializer(latest).data

    def get_can_cancel(self, obj):
        return obj.status in CANCELLABLE_STATUSES


class OrderCreateSerializer(serializers.Serializer):
    """
    Write serializer validating checkout input.
    Note: Prices, discounts, shipping, and totals are strictly computed on the server.
    """

    shipping_address_id = serializers.IntegerField(required=False, allow_null=True)
    payment_method = serializers.ChoiceField(
        choices=Payment.Method.choices,
        default=Payment.Method.COD,
        required=False,
    )
    notes = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_shipping_address_id(self, value):
        if value is None:
            return None
        user = self.context['request'].user
        address = Address.objects.filter(pk=value, user=user).first()
        if address is None:
            raise serializers.ValidationError(
                'Selected shipping address was not found for your account.'
            )
        return address


class OrderStatusUpdateSerializer(serializers.Serializer):
    """Admin-only serializer enforcing valid order status transitions."""

    status = serializers.ChoiceField(choices=Order.Status.choices)

    def validate_status(self, next_status):
        order = self.context['order']
        if next_status == order.status:
            return next_status
        allowed = ALLOWED_STATUS_TRANSITIONS.get(order.status, set())
        if next_status not in allowed:
            raise serializers.ValidationError(
                f'Cannot transition order from "{order.status}" to "{next_status}".'
            )
        return next_status
