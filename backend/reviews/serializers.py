from rest_framework import serializers

from products.models import Product

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    """Serializer for creating and displaying product reviews."""

    user_name = serializers.SerializerMethodField(read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        source='product',
        write_only=True,
    )
    product = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Review
        fields = [
            'id',
            'product',
            'product_id',
            'product_name',
            'user_name',
            'rating',
            'title',
            'comment',
            'is_verified_purchase',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'product',
            'product_name',
            'user_name',
            'is_verified_purchase',
            'created_at',
            'updated_at',
        ]

    def get_user_name(self, obj):
        full_name = obj.user.get_full_name().strip()
        return full_name or obj.user.username

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError('Rating must be between 1 and 5.')
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        product = attrs.get('product')
        if request and request.user.is_authenticated and product is not None:
            if self.instance is None and Review.objects.filter(
                user=request.user, product=product
            ).exists():
                raise serializers.ValidationError({
                    'product_id': 'You have already reviewed this product.',
                })
        return attrs
