import api from './axios'
import { normalizeCartItem } from './normalizers'

function mapCartResponse(data) {
  const items = (data.items || []).map(normalizeCartItem)
  return {
    id: data.id,
    items,
    totalItems: Number(data.total_items ?? 0),
    subtotal: Number(data.subtotal ?? 0),
  }
}

export async function fetchCart() {
  const { data } = await api.get('/cart/')
  return mapCartResponse(data)
}

export async function addCartItem(productId, quantity = 1) {
  const { data } = await api.post('/cart/add/', {
    product_id: Number(productId),
    quantity,
  })
  return mapCartResponse(data)
}

export async function updateCartItemQty(cartItemId, quantity) {
  const { data } = await api.patch(`/cart/update/${cartItemId}/`, { quantity })
  return normalizeCartItem(data)
}

export async function removeCartItem(cartItemId) {
  const { data } = await api.delete(`/cart/remove/${cartItemId}/`)
  return data
}
