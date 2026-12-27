from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q


class Cart(models.Model):
    """One active shopping cart per authenticated user."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='cart',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Cart'
        verbose_name_plural = 'Carts'

    @property
    def total_items(self):
        return sum(item.quantity for item in self.items.all())

    @property
    def subtotal(self):
        return sum(
            (item.line_total for item in self.items.select_related('product')),
            Decimal('0.00'),
        )

    def __str__(self):
        return f'Cart ({self.user})'


class CartItem(models.Model):
    """Unique product entry inside a shopping cart."""

    cart = models.ForeignKey(
        Cart,
        on_delete=models.CASCADE,
        related_name='items',
    )
    product = models.ForeignKey(
        'products.Product',
        on_delete=models.CASCADE,
        related_name='cart_items',
    )
    quantity = models.PositiveIntegerField(
        default=1,
        validators=[MinValueValidator(1)],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']
        verbose_name = 'Cart Item'
        verbose_name_plural = 'Cart Items'
        constraints = [
            models.UniqueConstraint(
                fields=['cart', 'product'],
                name='unique_cart_product',
            ),
            models.CheckConstraint(
                condition=Q(quantity__gte=1),
                name='cart_item_quantity_gte_one',
            ),
        ]

    @property
    def line_total(self):
        return self.product.final_price * self.quantity

    def clean(self):
        super().clean()
        if self.product_id:
            if not self.product.is_available:
                raise ValidationError({
                    'product': f'{self.product.name} is currently unavailable.',
                })
            if self.quantity and self.quantity > self.product.stock_quantity:
                raise ValidationError({
                    'quantity': (
                        f'Only {self.product.stock_quantity} unit(s) of '
                        f'{self.product.name} available in stock.'
                    ),
                })

    def __str__(self):
        return f'{self.quantity} x {self.product.name} ({self.cart.user})'
