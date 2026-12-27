from django.db import IntegrityError
from rest_framework import filters, generics, permissions, status
from rest_framework.response import Response

from config.permissions import IsAdminRole
from orders.models import Order, OrderItem

from .models import Review
from .serializers import ReviewSerializer


class ReviewCreateView(generics.CreateAPIView):
    """
    POST /api/reviews/ — Submit a review for a product (authenticated, 1 per user/product).
    Automatically marks `is_verified_purchase=True` if the user has a confirmed/delivered order.
    """

    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        product = serializer.validated_data['product']
        is_verified = OrderItem.objects.filter(
            order__user=request.user,
            product=product,
            order__status__in=[
                Order.Status.CONFIRMED,
                Order.Status.PROCESSING,
                Order.Status.SHIPPED,
                Order.Status.DELIVERED,
            ],
        ).exists()

        try:
            review = serializer.save(user=request.user, is_verified_purchase=is_verified)
        except IntegrityError:
            return Response(
                {'product_id': ['You have already reviewed this product.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        headers = self.get_success_headers(serializer.data)
        return Response(
            self.get_serializer(review).data,
            status=status.HTTP_201_CREATED,
            headers=headers,
        )


class AdminReviewListView(generics.ListAPIView):
    """GET /api/reviews/admin/ — Administrator-only searchable review moderation list."""

    serializer_class = ReviewSerializer
    permission_classes = [IsAdminRole]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'comment', 'product__name', 'user__email', 'user__username']
    ordering_fields = ['created_at', 'rating']
    ordering = ['-created_at']

    def get_queryset(self):
        qs = Review.objects.select_related('user', 'product')
        rating = self.request.query_params.get('rating')
        if rating and rating.isdigit():
            qs = qs.filter(rating=int(rating))
        return qs


class AdminReviewDeleteView(generics.DestroyAPIView):
    """DELETE /api/reviews/admin/{id}/ — Administrator-only review deletion."""

    permission_classes = [IsAdminRole]
    queryset = Review.objects.all()
