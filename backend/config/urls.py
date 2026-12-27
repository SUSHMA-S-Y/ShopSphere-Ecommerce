"""
Root URL configuration for ShopSphere API.
"""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)


from .admin_views import AdminDashboardAnalyticsView


@api_view(['GET'])
@permission_classes([AllowAny])
def api_health_check(request):
    """Lightweight health endpoint to verify backend API and CORS connectivity."""
    return Response({
        'status': 'ok',
        'service': 'ShopSphere API',
    })


urlpatterns = [
    path('admin/', admin.site.urls),

    # API Health Check
    path('api/health/', api_health_check, name='api-health'),

    # JWT Authentication endpoints (SimpleJWT)
    path('api/auth/token/', TokenObtainPairView.as_view(), name='token-obtain-pair'),
    path('api/auth/token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('api/auth/token/verify/', TokenVerifyView.as_view(), name='token-verify'),

    # Admin Analytics
    path('api/admin/dashboard/', AdminDashboardAnalyticsView.as_view(), name='admin-dashboard'),

    # Domain app routes
    path('api/accounts/', include('accounts.urls')),
    path('api/categories/', include('products.category_urls')),
    path('api/products/', include('products.urls')),
    path('api/wishlist/', include('products.wishlist_urls')),
    path('api/cart/', include('cart.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/payments/', include('payments.urls')),
    path('api/reviews/', include('reviews.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
