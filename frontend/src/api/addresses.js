import api from './axios'

export async function fetchAddresses() {
  const { data } = await api.get('/accounts/addresses/', { params: { page_size: 50 } })
  return Array.isArray(data) ? data : data.results || []
}

export async function createAddress(payload) {
  const { data } = await api.post('/accounts/addresses/', payload)
  return data
}

export async function updateAddress(id, payload) {
  const { data } = await api.patch(`/accounts/addresses/${id}/`, payload)
  return data
}

export async function deleteAddress(id) {
  await api.delete(`/accounts/addresses/${id}/`)
}
