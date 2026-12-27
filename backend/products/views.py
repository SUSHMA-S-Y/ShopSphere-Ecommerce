from decimal import Decimal, InvalidOperation
from pathlib import Path

from django.db import IntegrityError, transaction
from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404
from PIL import Image, UnidentifiedImageError
from rest_framework import filters, generics, permissions, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from config.permissions import IsAdminOrReadOnly, IsAdminRole
from reviews.models import Review
from reviews.serializers import ReviewSerializer

from .models import Category, Product, ProductImage, Wishlist
from .serializers import (
    CategorySerializer,
    ProductDetailSerializer,
    ProductImageSerializer,
    ProductListSerializer,
    WishlistAddSerializer,
    WishlistItemSerializer,
)


def _parse_decimal_param(raw_value, param_name):
    try:
        return Decimal(raw_value)
    except (InvalidOperation, TypeError):
        raise ValidationError({param_name: f'Invalid numeric value for {param_name}.'})


class CategoryViewSet(viewsets.ModelViewSet):
    """
    List/retrieve categories publicly; create/update/delete restricted to admins.
    GET /api/categories/
    """

    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_at']
    ordering = ['name']

    def get_queryset(self):
        queryset = Category.objects.annotate(product_count=Count('products', distinct=True))
        user = self.request.user
        is_admin = bool(
            user and user.is_authenticated and (user.is_staff or getattr(user, 'role', None) == 'admin')
        )
        if not is_admin:
            queryset = queryset.filter(is_active=True)
        return queryset


    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        if category.products.exists():
            raise ValidationError({
                'detail': 'Cannot delete a category that still has products. Reassign or remove them first.',
            })
        return super().destroy(request, *args, **kwargs)


ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
ALLOWED_IMAGE_CONTENT_TYPES = {'image/jpeg', 'image/png', 'image/webp'}
MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


class ProductImageUploadView(APIView):
    """POST /api/products/{id}/images/ — Admin multipart image upload with strict validation."""

    permission_classes = [IsAdminRole]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        image_file = request.FILES.get('image')
        if image_file is None:
            raise ValidationError({'image': 'Please attach an image file.'})

        ext = Path(image_file.name).suffix.lower()
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise ValidationError({
                'image': 'Unsupported file type. Allowed formats: JPEG, PNG, WebP.',
            })
        if image_file.content_type not in ALLOWED_IMAGE_CONTENT_TYPES:
            raise ValidationError({
                'image': 'Invalid image MIME type. Allowed types: image/jpeg, image/png, image/webp.',
            })
        if image_file.size > MAX_IMAGE_UPLOAD_BYTES:
            raise ValidationError({
                'image': 'Image exceeds maximum allowed size of 5 MB.',
            })

        try:
            with Image.open(image_file) as pil_img:
                pil_img.verify()
            image_file.seek(0)
        except (UnidentifiedImageError, OSError, SyntaxError):
            raise ValidationError({
                'image': 'Uploaded file is not a valid image.',
            })

        is_primary = str(request.data.get('is_primary', '')).lower() in ('true', '1', 'yes')
        if not product.images.exists():
            is_primary = True
        alt_text = str(request.data.get('alt_text', '')).strip() or product.name

        with transaction.atomic():
            if is_primary:
                ProductImage.objects.filter(product=product, is_primary=True).update(
                    is_primary=False
                )
            display_order = product.images.count()
            img = ProductImage.objects.create(
                product=product,
                image=image_file,
                alt_text=alt_text,
                is_primary=is_primary,
                display_order=display_order,
            )

        return Response(
            ProductImageSerializer(img, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class ProductImageDeleteView(APIView):
    """DELETE /api/products/{id}/images/{image_id}/ — Admin image deletion."""

    permission_classes = [IsAdminRole]

    def delete(self, request, pk, image_id):
        img = get_object_or_404(ProductImage, pk=image_id, product_id=pk)
        was_primary = img.is_primary
        img.delete()
        if was_primary:
            replacement = ProductImage.objects.filter(product_id=pk).first()
            if replacement:
                replacement.is_primary = True
                replacement.save(update_fields=['is_primary'])
        return Response({'detail': 'Image deleted.'}, status=status.HTTP_200_OK)


class ProductViewSet(viewsets.ModelViewSet):
    """
    Product catalog API with search, category/price/stock filtering, sorting, and pagination.
    Write operations (POST/PUT/PATCH/DELETE) require admin privileges.

    Supported query params:
      - ?search=phone
      - ?category=electronics (slug or numeric id)
      - ?ordering=price | -price | -created_at | name
      - ?min_price=100&max_price=500
      - ?in_stock=true
      - ?featured=true
    """

    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'brand', 'description', 'sku', 'category__name']
    ordering_fields = ['price', 'created_at', 'name', 'stock_quantity']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'list':
            return ProductListSerializer
        return ProductDetailSerializer

    def get_queryset(self):
        queryset = (
            Product.objects.select_related('category')
            .prefetch_related('images')
            .annotate(
                avg_rating=Avg('reviews__rating'),
                num_reviews=Count('reviews', distinct=True),
            )
        )

        params = self.request.query_params

        category = params.get('category')
        if category:
            if category.isdigit():
                queryset = queryset.filter(category_id=int(category))
            else:
                queryset = queryset.filter(category__slug=category.strip().lower())

        min_price = params.get('min_price')
        if min_price not in (None, ''):
            queryset = queryset.filter(price__gte=_parse_decimal_param(min_price, 'min_price'))

        max_price = params.get('max_price')
        if max_price not in (None, ''):
            queryset = queryset.filter(price__lte=_parse_decimal_param(max_price, 'max_price'))

        in_stock = params.get('in_stock')
        if in_stock and in_stock.lower() in ('true', '1', 'yes'):
            queryset = queryset.filter(is_available=True, stock_quantity__gt=0)

        featured = params.get('featured')
        if featured and featured.lower() in ('true', '1', 'yes'):
            queryset = queryset.filter(is_featured=True)

        low_stock = params.get('low_stock')
        if low_stock and low_stock.lower() in ('true', '1', 'yes'):
            queryset = queryset.filter(stock_quantity__lte=5)

        return queryset


class ProductReviewsListView(generics.ListAPIView):
    """GET /api/products/{id}/reviews/ — Public paginated reviews for a product."""

    serializer_class = ReviewSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        product = get_object_or_404(Product, pk=self.kwargs['pk'])
        return (
            Review.objects.filter(product=product)
            .select_related('user', 'product')
            .order_by('-created_at')
        )


class WishlistListView(generics.ListAPIView):
    """GET /api/wishlist/ — List the authenticated user's saved wishlist items."""

    serializer_class = WishlistItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Wishlist.objects.filter(user=self.request.user)
            .select_related('product', 'product__category')
            .prefetch_related('product__images')
            .order_by('-created_at')
        )


class WishlistAddView(APIView):
    """POST /api/wishlist/add/ — Add a product to the authenticated user's wishlist."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = WishlistAddSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data['product']

        try:
            wishlist_item = Wishlist.objects.create(user=request.user, product=product)
        except IntegrityError:
            return Response(
                {'product_id': ['This product is already in your wishlist.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        output = WishlistItemSerializer(wishlist_item, context={'request': request})
        return Response(output.data, status=status.HTTP_201_CREATED)


class WishlistRemoveView(APIView):
    """DELETE /api/wishlist/remove/{id}/ — Remove a wishlist entry owned by the user."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        wishlist_item = get_object_or_404(Wishlist, pk=pk, user=request.user)
        wishlist_item.delete()
        return Response(
            {'detail': 'Item removed from wishlist.'},
            status=status.HTTP_200_OK,
        )
