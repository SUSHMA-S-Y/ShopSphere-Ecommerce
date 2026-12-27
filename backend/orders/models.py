import uuid
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


def generate_order_number():
    """Generate a unique human-readable order number (e.g., SS-20261226-A1B2C3D4)."""
    date_part = timezone.now().strftime('%Y%m%d')
    unique_part = uuid.uuid4().hex[:8].upper()
    return f'SS-{date_part}-{unique_part}'


class Order(models.Model):
    """Customer order capturing pricing totals, status lifecycle, and address snapshot."""

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        CONFIRMED = 'confirmed', 'Confirmed'
        PROCESSING = 'processing', 'Processing'
        SHIPPED = 'shipped', 'Shipped'
        DELIVERED = 'delivered', 'Delivered'
        CANCELLED = 'cancelled', 'Cancelled'
        REFUNDED = 'refunded', 'Refunded'

    order_number = models.CharField(
        max_length=32,
        unique=True,
        editable=False,
        default=generate_order_number,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='orders',
    )
    shipping_address = models.ForeignKey(
        'accounts.Address',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='orders',
    )
    shipping_address_snapshot = models.JSONField(default=dict, blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    subtotal = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    discount_total = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    shipping_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    total_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Order'
        verbose_name_plural = 'Orders'
        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['order_number']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(subtotal__gte=0)
                & Q(discount_total__gte=0)
                & Q(shipping_fee__gte=0)
                & Q(total_amount__gte=0),
                name='order_amounts_non_negative',
            ),
        ]

    def clean(self):
        super().clean()
        expected = max(
            Decimal('0.00'),
            (self.subtotal or Decimal('0.00'))
            - (self.discount_total or Decimal('0.00'))
            + (self.shipping_fee or Decimal('0.00')),
        )
        if self.total_amount is not None and self.total_amount != expected:
            raise ValidationError({
                'total_amount': (
                    f'Total amount ({self.total_amount}) must equal '
                    f'subtotal - discount + shipping ({expected}).'
                ),
            })

    def save(self, *args, **kwargs):
        if self.shipping_address and not self.shipping_address_snapshot:
            self.shipping_address_snapshot = self.shipping_address.to_snapshot()
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.order_number} ({self.get_status_display()})'


class OrderItem(models.Model):
    """Line item inside an order preserving unit price and product name snapshots."""

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='items',
    )
    product = models.ForeignKey(
        'products.Product',
        on_delete=models.PROTECT,
        related_name='order_items',
    )
    product_name = models.CharField(max_length=255)
    unit_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    quantity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)],
    )
    subtotal = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['id']
        verbose_name = 'Order Item'
        verbose_name_plural = 'Order Items'
        constraints = [
            models.UniqueConstraint(
                fields=['order', 'product'],
                name='unique_order_product',
            ),
            models.CheckConstraint(
                condition=Q(quantity__gte=1),
                name='order_item_quantity_gte_one',
            ),
            models.CheckConstraint(
                condition=Q(unit_price__gte=0) & Q(subtotal__gte=0),
                name='order_item_amounts_non_negative',
            ),
        ]

    def clean(self):
        super().clean()
        if self.unit_price is not None and self.quantity is not None:
            expected_subtotal = self.unit_price * self.quantity
            if self.subtotal is not None and self.subtotal != expected_subtotal:
                raise ValidationError({
                    'subtotal': (
                        f'Subtotal ({self.subtotal}) must equal '
                        f'unit_price x quantity ({expected_subtotal}).'
                    ),
                })

    def save(self, *args, **kwargs):
        if self.product_id and not self.product_name:
            self.product_name = self.product.name
        if self.unit_price is not None and self.quantity is not None:
            self.subtotal = self.unit_price * self.quantity
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.quantity} x {self.product_name} ({self.order.order_number})'
