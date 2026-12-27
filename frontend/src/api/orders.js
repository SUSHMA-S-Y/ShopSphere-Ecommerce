import api from './axios'

export async function createOrder(payload = {}) {
  const { data } = await api.post('/orders/create/', payload)
  return data
}

export async function fetchOrders(params = {}) {
  const { data } = await api.get('/orders/', { params })
  return {
    count: data.count ?? 0,
    next: data.next,
    previous: data.previous,
    results: Array.isArray(data) ? data : data.results || [],
  }
}

export async function fetchOrderById(id) {
  const { data } = await api.get(`/orders/${id}/`)
  return data
}

export async function cancelOrder(id) {
  const { data } = await api.post(`/orders/${id}/cancel/`)
  return data
}

export async function updateOrderStatus(id, status) {
  const { data } = await api.patch(`/orders/${id}/status/`, { status })
  return data
}
