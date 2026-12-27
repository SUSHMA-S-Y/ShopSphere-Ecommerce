import api from './axios'
import { normalizeCategory, normalizeProduct } from './normalizers'

export async function fetchProducts(params = {}) {
  const { data } = await api.get('/products/', { params })
  return {
    count: data.count ?? 0,
    next: data.next,
    previous: data.previous,
    results: (data.results || []).map(normalizeProduct),
  }
}

export async function fetchProductById(id) {
  const { data } = await api.get(`/products/${id}/`)
  return normalizeProduct(data)
}

export async function fetchCategories(params = {}) {
  const { data } = await api.get('/categories/', { params: { page_size: 50, ...params } })
  const list = Array.isArray(data) ? data : data.results || []
  return list.map(normalizeCategory)
}

export async function fetchProductReviews(productId) {
  const { data } = await api.get(`/products/${productId}/reviews/`)
  return {
    count: data.count ?? 0,
    results: data.results || [],
  }
}

export async function createProductReview(payload) {
  const { data } = await api.post('/reviews/', payload)
  return data
}
