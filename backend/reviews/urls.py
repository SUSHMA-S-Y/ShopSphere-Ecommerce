from django.urls import path

from .views import AdminReviewDeleteView, AdminReviewListView, ReviewCreateView

app_name = 'reviews'

urlpatterns = [
    path('', ReviewCreateView.as_view(), name='review-create'),
    path('admin/', AdminReviewListView.as_view(), name='admin-review-list'),
    path('admin/<int:pk>/', AdminReviewDeleteView.as_view(), name='admin-review-delete'),
]
