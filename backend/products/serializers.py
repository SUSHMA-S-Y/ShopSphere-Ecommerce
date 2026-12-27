from decimal import Decimal

from django.db.models import Avg
from rest_framework import serializers

from .models import Category, Product, ProductImage, Wishlist


class CategorySerializer(serializers.ModelSerializer):
    """Serializer for product categories/departments."""

    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = [
            'id',
            'name',
            'slug',
            'description',
            'image',
            'is_active',
            'product_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'slug', 'product_count', 'created_at', 'updated_at']


class ProductImageSerializer(serializers.ModelSerializer):
    """Serializer for gallery images attached to a product."""

    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'alt_text', 'is_primary', 'display_order']
        read_only_fields = ['id']


class ProductListSerializer(serializers.ModelSerializer):
    """Compact product representation for catalog listing endpoints."""

    category = serializers.SlugRelatedField(read_only=True, slug_field='slug')
    category_name = serializers.CharField(source='category.name', read_only=True)
    primary_image = serializers.SerializerMethodField()
    final_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    discount_percentage = serializers.IntegerField(read_only=True)
    is_in_stock = serializers.BooleanField(read_only=True)
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id',
            'name',
            'slug',
            'brand',
            'sku',
            'category',
            'category_name',
            'price',
            'discount_price',
            'final_price',
            'discount_percentage',
            'stock_quantity',
            'is_available',
            'is_in_stock',
            'is_featured',
            'primary_image',
            'average_rating',
            'review_count',
            'created_at',
        ]

    def get_primary_image(self, obj):
        images = list(obj.images.all())
        if not images:
            return None
        primary = next((img for img in images if img.is_primary), images[0])
        request = self.context.get('request')
        url = primary.image.url
        return request.build_absolute_uri(url) if request else url

    def get_average_rating(self, obj):
        annotated = getattr(obj, 'avg_rating', None)
        if annotated is not None:
            return round(float(annotated), 2)
        result = obj.reviews.aggregate(avg=Avg('rating'))['avg']
        return round(float(result), 2) if result is not None else 0.0

    def get_review_count(self, obj):
        annotated = getattr(obj, 'num_reviews', None)
        if annotated is not None:
            return annotated
        return obj.reviews.count()


class ProductDetailSerializer(ProductListSerializer):
    """Detailed product representation including gallery images, description, and specs."""

    images = ProductImageSerializer(many=True, read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source='category',
        write_only=True,
    )

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            'category_id',
            'description',
            'specifications',
            'images',
            'updated_at',
        ]
        read_only_fields = ['id', 'slug', 'created_at', 'updated_at']

    def validate(self, attrs):
        price = attrs.get('price', getattr(self.instance, 'price', None))
        discount_price = attrs.get(
            'discount_price',
            getattr(self.instance, 'discount_price', None),
        )
        if price is not None and price <= Decimal('0.00'):
            raise serializers.ValidationError({'price': 'Price must be greater than zero.'})
        if discount_price is not None and price is not None and discount_price >= price:
            raise serializers.ValidationError({
                'discount_price': 'Discount price must be strictly less than the original price.',
            })
        return attrs


class WishlistItemSerializer(serializers.ModelSerializer):
    """Read serializer for wishlist entries with nested product summary."""

    product = ProductListSerializer(read_only=True)

    class Meta:
        model = Wishlist
        fields = ['id', 'product', 'created_at']
        read_only_fields = ['id', 'created_at']


class WishlistAddSerializer(serializers.Serializer):
    """Write serializer validating additions to the authenticated user's wishlist."""

    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(),
        source='product',
    )

    def validate_product_id(self, product):
        user = self.context['request'].user
        if Wishlist.objects.filter(user=user, product=product).exists():
            raise serializers.ValidationError('This product is already in your wishlist.')
        return product
