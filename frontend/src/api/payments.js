import api from './axios'

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(true))
      existing.addEventListener('error', () => resolve(false))
      return
    }
    const script = document.createElement('script')
    script.src = RAZORPAY_SCRIPT_SRC
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export async function createRazorpayOrder(orderId) {
  const { data } = await api.post('/payments/create-order/', { order_id: orderId })
  return data
}

export async function verifyRazorpayPayment(payload) {
  const { data } = await api.post('/payments/verify/', payload)
  return data
}

export async function reportPaymentFailure(payload) {
  const { data } = await api.post('/payments/failed/', payload)
  return data
}
