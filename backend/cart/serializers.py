from rest_framework import serializers

from products.models import Product
from products.serializers import ProductListSerializer

from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    """Read serializer for an item inside a user's shopping cart."""

    product = ProductListSerializer(read_only=True)
    line_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ['id', 'product', 'quantity', 'line_total', 'created_at', 'updated_at']
        read_only_fields = ['id', 'line_total', 'created_at', 'updated_at']


class CartSerializer(serializers.ModelSerializer):
    """Read serializer for the authenticated user's cart with totals."""

    items = CartItemSerializer(many=True, read_only=True)
    total_items = serializers.IntegerField(read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = Cart
        fields = ['id', 'items', 'total_items', 'subtotal', 'created_at', 'updated_at']
        read_only_fields = ['id', 'total_items', 'subtotal', 'created_at', 'updated_at']


class CartAddSerializer(serializers.Serializer):
    """Validation serializer for adding a product to the cart."""

    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        source='product',
    )
    quantity = serializers.IntegerField(min_value=1, default=1)

    def validate(self, attrs):
        product = attrs['product']
        quantity = attrs['quantity']

        if not product.is_available:
            raise serializers.ValidationError({
                'product_id': f'{product.name} is currently unavailable.',
            })
        if product.stock_quantity < 1:
            raise serializers.ValidationError({
                'product_id': f'{product.name} is out of stock.',
            })

        cart = self.context.get('cart')
        existing_qty = 0
        if cart is not None:
            existing = CartItem.objects.filter(cart=cart, product=product).first()
            if existing:
                existing_qty = existing.quantity

        if existing_qty + quantity > product.stock_quantity:
            raise serializers.ValidationError({
                'quantity': (
                    f'Only {product.stock_quantity} unit(s) available in stock '
                    f'(currently {existing_qty} in your cart).'
                ),
            })

        return attrs


class CartItemUpdateSerializer(serializers.Serializer):
    """Validation serializer for updating quantity on an existing cart item."""

    quantity = serializers.IntegerField(min_value=1)

    def validate_quantity(self, value):
        cart_item = self.context['cart_item']
        product = cart_item.product

        if not product.is_available:
            raise serializers.ValidationError(f'{product.name} is currently unavailable.')
        if value > product.stock_quantity:
            raise serializers.ValidationError(
                f'Only {product.stock_quantity} unit(s) of {product.name} available in stock.'
            )
        return value
