import api from './axios'

// Analytics
export async function fetchDashboardAnalytics() {
  const { data } = await api.get('/admin/dashboard/')
  return data
}

// Products
export async function fetchAdminProducts(params = {}) {
  const { data } = await api.get('/products/', { params })
  return data
}

export async function fetchAdminProduct(id) {
  const { data } = await api.get(`/products/${id}/`)
  return data
}

export async function createAdminProduct(payload) {
  const { data } = await api.post('/products/', payload)
  return data
}

export async function updateAdminProduct(id, payload) {
  const { data } = await api.patch(`/products/${id}/`, payload)
  return data
}

export async function deleteAdminProduct(id) {
  await api.delete(`/products/${id}/`)
}

export async function uploadProductImage(productId, file, isPrimary = false, altText = '') {
  const formData = new FormData()
  formData.append('image', file)
  formData.append('is_primary', isPrimary ? 'true' : 'false')
  if (altText) formData.append('alt_text', altText)
  const { data } = await api.post(`/products/${productId}/images/`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function deleteProductImage(productId, imageId) {
  await api.delete(`/products/${productId}/images/${imageId}/`)
}

// Categories
export async function fetchAdminCategories(params = {}) {
  const { data } = await api.get('/categories/', { params })
  return data
}

export async function createAdminCategory(payload) {
  const { data } = await api.post('/categories/', payload)
  return data
}

export async function updateAdminCategory(id, payload) {
  const { data } = await api.patch(`/categories/${id}/`, payload)
  return data
}

export async function deleteAdminCategory(id) {
  await api.delete(`/categories/${id}/`)
}

// Customers / Users
export async function fetchAdminUsers(params = {}) {
  const { data } = await api.get('/accounts/admin/users/', { params })
  return data
}

export async function updateAdminUserActive(id, isActive) {
  const { data } = await api.patch(`/accounts/admin/users/${id}/`, { is_active: isActive })
  return data
}

// Orders
export async function fetchAdminOrders(params = {}) {
  const { data } = await api.get('/orders/', { params })
  return data
}

export async function updateAdminOrderStatus(id, status) {
  const { data } = await api.patch(`/orders/${id}/status/`, { status })
  return data
}

// Payments
export async function fetchAdminPayments(params = {}) {
  const { data } = await api.get('/payments/admin/', { params })
  return data
}

// Reviews
export async function fetchAdminReviews(params = {}) {
  const { data } = await api.get('/reviews/admin/', { params })
  return data
}

export async function deleteAdminReview(id) {
  await api.delete(`/reviews/admin/${id}/`)
}
