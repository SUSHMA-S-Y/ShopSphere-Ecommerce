from django.urls import path

from .views import WishlistAddView, WishlistListView, WishlistRemoveView

app_name = 'wishlist'

urlpatterns = [
    path('', WishlistListView.as_view(), name='wishlist-list'),
    path('add/', WishlistAddView.as_view(), name='wishlist-add'),
    path('remove/<int:pk>/', WishlistRemoveView.as_view(), name='wishlist-remove'),
]
