from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Cart, CartItem
from .serializers import (
    CartAddSerializer,
    CartItemSerializer,
    CartItemUpdateSerializer,
    CartSerializer,
)


def _get_or_create_user_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


def _serialize_cart(cart, request):
    refreshed = (
        Cart.objects.prefetch_related('items__product__category', 'items__product__images')
        .get(pk=cart.pk)
    )
    return CartSerializer(refreshed, context={'request': request}).data


class CartDetailView(APIView):
    """GET /api/cart/ — Retrieve the authenticated user's shopping cart."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart = _get_or_create_user_cart(request.user)
        return Response(_serialize_cart(cart, request), status=status.HTTP_200_OK)


class CartAddView(APIView):
    """POST /api/cart/add/ — Add a product to the cart or increment its quantity."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        cart = _get_or_create_user_cart(request.user)
        serializer = CartAddSerializer(
            data=request.data,
            context={'request': request, 'cart': cart},
        )
        serializer.is_valid(raise_exception=True)

        product = serializer.validated_data['product']
        quantity = serializer.validated_data['quantity']

        with transaction.atomic():
            item, created = CartItem.objects.select_for_update().get_or_create(
                cart=cart,
                product=product,
                defaults={'quantity': quantity},
            )
            if not created:
                item.quantity += quantity
                item.full_clean()
                item.save(update_fields=['quantity', 'updated_at'])

        return Response(
            _serialize_cart(cart, request),
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class CartItemUpdateView(APIView):
    """PATCH /api/cart/update/{id}/ — Update quantity of a cart item owned by the user."""

    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        cart_item = get_object_or_404(
            CartItem.objects.select_related('cart', 'product'),
            pk=pk,
            cart__user=request.user,
        )
        serializer = CartItemUpdateSerializer(
            data=request.data,
            context={'request': request, 'cart_item': cart_item},
        )
        serializer.is_valid(raise_exception=True)

        cart_item.quantity = serializer.validated_data['quantity']
        cart_item.full_clean()
        cart_item.save(update_fields=['quantity', 'updated_at'])

        output = CartItemSerializer(cart_item, context={'request': request})
        return Response(output.data, status=status.HTTP_200_OK)


class CartItemRemoveView(APIView):
    """DELETE /api/cart/remove/{id}/ — Remove a cart item owned by the user."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        cart_item = get_object_or_404(
            CartItem.objects.select_related('cart'),
            pk=pk,
            cart__user=request.user,
        )
        cart_item.delete()
        return Response(
            {'detail': 'Item removed from cart.'},
            status=status.HTTP_200_OK,
        )
