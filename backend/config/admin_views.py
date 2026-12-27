from datetime import datetime, timedelta
from decimal import Decimal

from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from config.permissions import IsAdminRole
from orders.models import Order, OrderItem
from orders.serializers import OrderSerializer
from products.models import Product
from products.serializers import ProductListSerializer


def _last_six_months():
    now = timezone.now()
    months = []
    year, month = now.year, now.month
    for _ in range(6):
        months.append((year, month))
        month -= 1
        if month == 0:
            month = 12
            year -= 1
    months.reverse()
    return months


class AdminDashboardAnalyticsView(APIView):
    """
    GET /api/admin/dashboard/ — Administrator-only analytics summary:
    total_revenue, total_orders, total_customers, total_products,
    recent_orders, best_selling_products, monthly_sales (6 months), low_stock_products.
    """

    permission_classes = [IsAdminRole]

    def get(self, request):
        active_orders = Order.objects.exclude(
            status__in=[Order.Status.CANCELLED, Order.Status.REFUNDED]
        )
        total_revenue = (
            active_orders.aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')
        )
        total_orders = Order.objects.count()
        total_customers = User.objects.filter(role=User.Role.CUSTOMER).count()
        total_products = Product.objects.count()

        recent_orders_qs = (
            Order.objects.select_related('user')
            .prefetch_related('items__product', 'payments')
            .order_by('-created_at')[:6]
        )
        recent_orders = OrderSerializer(recent_orders_qs, many=True).data

        # Best-selling products aggregated from non-cancelled orders
        top_items = (
            OrderItem.objects.exclude(
                order__status__in=[Order.Status.CANCELLED, Order.Status.REFUNDED]
            )
            .values('product_id', 'product_name')
            .annotate(
                units_sold=Sum('quantity'),
                revenue=Sum('subtotal'),
            )
            .order_by('-units_sold', '-revenue')[:5]
        )
        best_selling_products = [
            {
                'product_id': row['product_id'],
                'name': row['product_name'],
                'units_sold': row['units_sold'] or 0,
                'revenue': str(row['revenue'] or Decimal('0.00')),
            }
            for row in top_items
        ]

        # SQLite-safe monthly sales buckets for the last 6 months
        month_keys = _last_six_months()
        bucket_map = {
            (y, m): {
                'month': datetime(y, m, 1).strftime('%b %Y'),
                'revenue': Decimal('0.00'),
                'orders': 0,
            }
            for y, m in month_keys
        }
        cutoff = timezone.make_aware(datetime(month_keys[0][0], month_keys[0][1], 1))
        for order_date, amount in active_orders.filter(created_at__gte=cutoff).values_list(
            'created_at', 'total_amount'
        ):
            key = (order_date.year, order_date.month)
            if key in bucket_map:
                bucket_map[key]['revenue'] += amount or Decimal('0.00')
                bucket_map[key]['orders'] += 1

        monthly_sales = [
            {
                'month': entry['month'],
                'revenue': float(entry['revenue']),
                'orders': entry['orders'],
            }
            for entry in bucket_map.values()
        ]

        low_stock_qs = (
            Product.objects.select_related('category')
            .prefetch_related('images')
            .filter(stock_quantity__lte=5)
            .order_by('stock_quantity', 'name')[:8]
        )
        low_stock_products = ProductListSerializer(
            low_stock_qs, many=True, context={'request': request}
        ).data

        return Response(
            {
                'total_revenue': str(total_revenue),
                'total_orders': total_orders,
                'total_customers': total_customers,
                'total_products': total_products,
                'recent_orders': recent_orders,
                'best_selling_products': best_selling_products,
                'monthly_sales': monthly_sales,
                'low_stock_products': low_stock_products,
            },
            status=status.HTTP_200_OK,
        )
