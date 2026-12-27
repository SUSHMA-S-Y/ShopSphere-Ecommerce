from django.urls import path

from .views import (
    CartAddView,
    CartDetailView,
    CartItemRemoveView,
    CartItemUpdateView,
)

app_name = 'cart'

urlpatterns = [
    path('', CartDetailView.as_view(), name='cart-detail'),
    path('add/', CartAddView.as_view(), name='cart-add'),
    path('update/<int:pk>/', CartItemUpdateView.as_view(), name='cart-item-update'),
    path('remove/<int:pk>/', CartItemRemoveView.as_view(), name='cart-item-remove'),
]
