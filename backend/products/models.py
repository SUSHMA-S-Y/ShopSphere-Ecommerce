from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils.text import slugify


class Category(models.Model):
    """Product department/category."""

    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField(blank=True)
    image = models.ImageField(
        upload_to='categories/',
        blank=True,
        null=True,
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Category'
        verbose_name_plural = 'Categories'

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    """Core catalog product with pricing, discount, stock tracking, and specs."""

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name='products',
    )
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=280, unique=True, blank=True)
    brand = models.CharField(max_length=120, blank=True)
    sku = models.CharField(max_length=64, unique=True)
    description = models.TextField(blank=True)
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
    )
    discount_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    stock_quantity = models.PositiveIntegerField(default=0)
    is_available = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    specifications = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Product'
        verbose_name_plural = 'Products'
        indexes = [
            models.Index(fields=['slug']),
            models.Index(fields=['category', 'is_available']),
            models.Index(fields=['price']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(price__gt=0),
                name='product_price_gt_zero',
            ),
            models.CheckConstraint(
                condition=Q(discount_price__isnull=True)
                | (Q(discount_price__gte=0) & Q(discount_price__lt=F('price'))),
                name='product_discount_lt_price',
            ),
            models.CheckConstraint(
                condition=Q(stock_quantity__gte=0),
                name='product_stock_non_negative',
            ),
        ]

    @property
    def final_price(self):
        """Return effective selling price (discount_price if set, otherwise price)."""
        if self.discount_price is not None:
            return self.discount_price
        return self.price

    @property
    def discount_percentage(self):
        """Return integer percentage discount (0 when not discounted)."""
        if self.discount_price is None or not self.price:
            return 0
        discount = ((self.price - self.discount_price) / self.price) * Decimal('100')
        return int(round(discount))

    @property
    def is_in_stock(self):
        """True when product is listed as available and has positive stock."""
        return self.is_available and self.stock_quantity > 0

    def clean(self):
        super().clean()
        if self.discount_price is not None and self.price is not None:
            if self.discount_price >= self.price:
                raise ValidationError({
                    'discount_price': 'Discount price must be strictly less than the original price.',
                })

    def reduce_stock(self, quantity):
        """Validate and decrement stock count atomically on order placement."""
        if quantity <= 0:
            raise ValidationError('Quantity to deduct must be greater than zero.')
        if quantity > self.stock_quantity:
            raise ValidationError(
                f'Insufficient stock for {self.name}. Available: {self.stock_quantity}.'
            )
        self.stock_quantity -= quantity
        self.save(update_fields=['stock_quantity', 'updated_at'])

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name)
            candidate = base_slug
            counter = 1
            while Product.objects.filter(slug=candidate).exclude(pk=self.pk).exists():
                counter += 1
                candidate = f'{base_slug}-{counter}'
            self.slug = candidate
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    """Gallery image associated with a product (at most one marked primary)."""

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='images',
    )
    image = models.ImageField(upload_to='products/gallery/')
    alt_text = models.CharField(max_length=255, blank=True)
    is_primary = models.BooleanField(default=False)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-is_primary', 'display_order', 'id']
        verbose_name = 'Product Image'
        verbose_name_plural = 'Product Images'
        constraints = [
            models.UniqueConstraint(
                fields=['product'],
                condition=Q(is_primary=True),
                name='unique_primary_image_per_product',
            ),
        ]

    def __str__(self):
        label = ' (Primary)' if self.is_primary else ''
        return f'{self.product.name} — Image {self.id}{label}'


class Wishlist(models.Model):
    """Saved product entry in a user's wishlist (no duplicates allowed)."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='wishlist_items',
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='wishlisted_by',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Wishlist Item'
        verbose_name_plural = 'Wishlist Items'
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'product'],
                name='unique_user_product_wishlist',
            ),
        ]

    def __str__(self):
        return f'{self.user} ♥ {self.product.name}'
