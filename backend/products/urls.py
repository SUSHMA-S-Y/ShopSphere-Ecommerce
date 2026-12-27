from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ProductImageDeleteView,
    ProductImageUploadView,
    ProductReviewsListView,
    ProductViewSet,
)

app_name = 'products'

router = DefaultRouter()
router.register('', ProductViewSet, basename='product')

urlpatterns = [
    path('<int:pk>/reviews/', ProductReviewsListView.as_view(), name='product-reviews'),
    path('<int:pk>/images/', ProductImageUploadView.as_view(), name='product-image-upload'),
    path(
        '<int:pk>/images/<int:image_id>/',
        ProductImageDeleteView.as_view(),
        name='product-image-delete',
    ),
    path('', include(router.urls)),
]
