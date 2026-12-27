import api from './axios'
import { normalizeWishlistItem } from './normalizers'

export async function fetchWishlist() {
  const { data } = await api.get('/wishlist/', { params: { page_size: 50 } })
  const list = Array.isArray(data) ? data : data.results || []
  return list.map(normalizeWishlistItem)
}

export async function addWishlistItem(productId) {
  const { data } = await api.post('/wishlist/add/', {
    product_id: Number(productId),
  })
  return normalizeWishlistItem(data)
}

export async function removeWishlistItem(wishlistId) {
  const { data } = await api.delete(`/wishlist/remove/${wishlistId}/`)
  return data
}
