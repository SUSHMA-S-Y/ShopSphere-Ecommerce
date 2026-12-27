from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


class Payment(models.Model):
    """Payment transaction attempt associated with a customer order (Razorpay or COD)."""

    class Method(models.TextChoices):
        CARD = 'card', 'Credit / Debit Card'
        UPI = 'upi', 'UPI'
        NET_BANKING = 'net_banking', 'Net Banking'
        WALLET = 'wallet', 'Digital Wallet'
        COD = 'cod', 'Cash on Delivery'

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        PROCESSING = 'processing', 'Processing'
        COMPLETED = 'completed', 'Completed'
        FAILED = 'failed', 'Failed'
        CANCELLED = 'cancelled', 'Cancelled'
        REFUNDED = 'refunded', 'Refunded'

    order = models.ForeignKey(
        'orders.Order',
        on_delete=models.PROTECT,
        related_name='payments',
    )
    method = models.CharField(
        max_length=20,
        choices=Method.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
    )
    currency = models.CharField(max_length=3, default='USD')
    transaction_id = models.CharField(
        max_length=120,
        unique=True,
        null=True,
        blank=True,
    )
    razorpay_order_id = models.CharField(
        max_length=120,
        unique=True,
        null=True,
        blank=True,
        db_index=True,
    )
    razorpay_payment_id = models.CharField(
        max_length=120,
        unique=True,
        null=True,
        blank=True,
    )
    razorpay_signature = models.CharField(max_length=255, blank=True)
    failure_reason = models.TextField(blank=True)
    gateway_response = models.JSONField(default=dict, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Payment'
        verbose_name_plural = 'Payments'
        indexes = [
            models.Index(fields=['order', 'status']),
            models.Index(fields=['transaction_id']),
            models.Index(fields=['razorpay_order_id']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(amount__gt=0),
                name='payment_amount_gt_zero',
            ),
        ]

    def clean(self):
        super().clean()
        if self.currency:
            self.currency = self.currency.strip().upper()
        if (
            self.status == self.Status.COMPLETED
            and self.order_id
            and self.amount is not None
            and self.order.total_amount > 0
            and self.amount != self.order.total_amount
        ):
            raise ValidationError({
                'amount': (
                    f'Completed payment amount ({self.amount}) must match '
                    f'order total ({self.order.total_amount}).'
                ),
            })

    def save(self, *args, **kwargs):
        if self.currency:
            self.currency = self.currency.strip().upper()
        if self.status == self.Status.COMPLETED and self.paid_at is None:
            self.paid_at = timezone.now()
        super().save(*args, **kwargs)

    def __str__(self):
        return (
            f'Payment #{self.id} — {self.order.order_number} '
            f'({self.get_status_display()}, {self.currency} {self.amount})'
        )
