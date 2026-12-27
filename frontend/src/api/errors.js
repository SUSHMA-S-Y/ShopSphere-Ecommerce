export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (!data) {
    if (error?.message === 'Network Error') {
      return 'Unable to reach the ShopSphere server. Please ensure the backend is running.'
    }
    return fallback
  }
  if (typeof data === 'string') return data
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.non_field_errors) && data.non_field_errors.length > 0) {
    return data.non_field_errors[0]
  }
  const firstKey = Object.keys(data)[0]
  if (firstKey) {
    const val = data[firstKey]
    if (Array.isArray(val) && val.length > 0) return String(val[0])
    if (typeof val === 'string') return val
  }
  return fallback
}

export function extractFieldErrors(error) {
  const data = error?.response?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  const fields = {}
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'non_field_errors') continue
    fields[key] = Array.isArray(value) ? String(value[0]) : String(value)
  }
  return fields
}
