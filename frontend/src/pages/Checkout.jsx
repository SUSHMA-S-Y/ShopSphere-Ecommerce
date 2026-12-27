import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Banknote,
  Check,
  CreditCard,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react'
import { createAddress, deleteAddress, fetchAddresses } from '../api/addresses'
import { extractApiError, extractFieldErrors } from '../api/errors'
import {
  createRazorpayOrder,
  loadRazorpayScript,
  reportPaymentFailure,
  verifyRazorpayPayment,
} from '../api/payments'
import { useStore } from '../context/store'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const PAYMENT_OPTIONS = [
  {
    id: 'card',
    label: 'Online Payment (Razorpay)',
    subtitle: 'Cards, UPI, Net Banking & Wallets (Test Mode)',
    icon: CreditCard,
  },
  {
    id: 'cod',
    label: 'Cash on Delivery',
    subtitle: 'Pay in cash when your order arrives',
    icon: Banknote,
  },
]

const EMPTY_ADDRESS_FORM = {
  full_name: '',
  phone_number: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  postal_code: '',
  country: 'United States',
  is_default: false,
}

function Checkout() {
  const navigate = useNavigate()
  const {
    cart,
    cartLoading,
    cartSubtotal,
    shippingFee,
    cartTotal,
    freeShippingThreshold,
    checkout,
    refreshCart,
    showToast,
  } = useStore()

  const [addresses, setAddresses] = useState([])
  const [addressesLoading, setAddressesLoading] = useState(true)
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS_FORM)
  const [addressErrors, setAddressErrors] = useState({})
  const [savingAddress, setSavingAddress] = useState(false)

  const [paymentMethod, setPaymentMethod] = useState('card')
  const [notes, setNotes] = useState('')
  const [orderError, setOrderError] = useState('')
  const [placingOrder, setPlacingOrder] = useState(false)

  useEffect(() => {
    let active = true
    fetchAddresses()
      .then((list) => {
        if (!active) return
        setAddresses(list)
        if (list.length > 0) {
          const def = list.find((a) => a.is_default) || list[0]
          setSelectedAddressId(def.id)
        } else {
          setShowAddressForm(true)
        }
      })
      .catch(() => {
        if (active) setShowAddressForm(true)
      })
      .finally(() => {
        if (active) setAddressesLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  function updateAddressField(name, value) {
    setAddressForm((prev) => ({ ...prev, [name]: value }))
    if (addressErrors[name]) {
      setAddressErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  function validateAddressForm() {
    const next = {}
    if (!addressForm.full_name.trim()) next.full_name = 'Full name is required.'
    if (!addressForm.phone_number.trim()) next.phone_number = 'Phone number is required.'
    if (!addressForm.address_line1.trim()) next.address_line1 = 'Street address is required.'
    if (!addressForm.city.trim()) next.city = 'City is required.'
    if (!addressForm.state.trim()) next.state = 'State is required.'
    if (!addressForm.postal_code.trim()) next.postal_code = 'Postal code is required.'
    setAddressErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSaveAddress(event) {
    event.preventDefault()
    if (!validateAddressForm()) return
    setSavingAddress(true)
    try {
      const created = await createAddress({
        ...addressForm,
        address_type: 'shipping',
      })
      setAddresses((prev) => {
        const updated = created.is_default ? prev.map((a) => ({ ...a, is_default: false })) : prev
        return [created, ...updated]
      })
      setSelectedAddressId(created.id)
      setAddressForm(EMPTY_ADDRESS_FORM)
      setShowAddressForm(false)
      showToast('Shipping address saved', 'success')
    } catch (error) {
      setAddressErrors(extractFieldErrors(error))
      showToast(extractApiError(error, 'Could not save shipping address.'))
    } finally {
      setSavingAddress(false)
    }
  }

  async function handleDeleteAddress(id) {
    try {
      await deleteAddress(id)
      setAddresses((prev) => {
        const remaining = prev.filter((a) => a.id !== id)
        if (selectedAddressId === id) {
          setSelectedAddressId(remaining[0]?.id || null)
          if (remaining.length === 0) setShowAddressForm(true)
        }
        return remaining
      })
      showToast('Address removed')
    } catch (error) {
      showToast(extractApiError(error, 'Could not remove address.'))
    }
  }

  async function openRazorpayCheckout(order) {
    const scriptLoaded = await loadRazorpayScript()
    if (!scriptLoaded) {
      showToast('Could not load Razorpay Checkout SDK. You can retry payment from Order Details.')
      navigate(`/orders/${order.id}`, { replace: true })
      return
    }

    let rzpData
    try {
      rzpData = await createRazorpayOrder(order.id)
    } catch (err) {
      const message = extractApiError(err, 'Could not initialize Razorpay payment.')
      setOrderError(`${message} Your order (${order.order_number}) is saved as Pending.`)
      showToast(message)
      navigate(`/orders/${order.id}`, { replace: true })
      return
    }

    let handled = false

    const options = {
      key: rzpData.key_id,
      amount: rzpData.amount,
      currency: rzpData.currency,
      name: 'ShopSphere',
      description: `Order ${rzpData.order_number}`,
      order_id: rzpData.razorpay_order_id,
      prefill: rzpData.prefill,
      theme: { color: '#1d4ed8' },
      handler: async (response) => {
        handled = true
        try {
          // NEVER trust frontend callback alone — verify HMAC signature on Django backend
          const verified = await verifyRazorpayPayment({
            order_id: order.id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          })
          showToast('Payment verified! Order confirmed.', 'success')
          navigate(`/orders/${order.id}/confirmation`, {
            state: { order: verified.order },
            replace: true,
          })
        } catch (verifyErr) {
          const msg = extractApiError(verifyErr, 'Payment verification failed on server.')
          showToast(msg)
          navigate(`/orders/${order.id}`, { replace: true })
        }
      },
      modal: {
        ondismiss: async () => {
          if (handled) return
          handled = true
          try {
            await reportPaymentFailure({
              order_id: order.id,
              razorpay_order_id: rzpData.razorpay_order_id,
              reason: 'Payment cancelled by customer.',
              cancelled: true,
            })
          } catch {
            // Non-blocking
          }
          showToast('Payment cancelled. You can retry anytime from Order Details.')
          navigate(`/orders/${order.id}`, { replace: true })
        },
      },
    }

    const rzp = new window.Razorpay(options)
    rzp.on('payment.failed', async (response) => {
      if (handled) return
      handled = true
      const reason = response.error?.description || 'Payment failed at Razorpay.'
      const code = response.error?.code || ''
      try {
        await reportPaymentFailure({
          order_id: order.id,
          razorpay_order_id: rzpData.razorpay_order_id,
          reason,
          code,
          cancelled: false,
        })
      } catch {
        // Non-blocking
      }
      showToast(`Payment failed: ${reason}`)
      navigate(`/orders/${order.id}`, { replace: true })
    })

    rzp.open()
  }

  async function handlePlaceOrder() {
    setOrderError('')
    if (!selectedAddressId) {
      setOrderError('Please select or add a shipping address before placing your order.')
      return
    }
    if (cart.length === 0) {
      setOrderError('Your cart is empty.')
      return
    }

    setPlacingOrder(true)
    try {
      // Never submit prices/totals from frontend; Django calculates everything atomically
      const order = await checkout({
        shipping_address_id: selectedAddressId,
        payment_method: paymentMethod,
        notes: notes.trim(),
      })
      if (!order) return

      if (paymentMethod === 'cod') {
        navigate(`/orders/${order.id}/confirmation`, { state: { order }, replace: true })
      } else {
        await openRazorpayCheckout(order)
      }
    } catch (error) {
      setOrderError(extractApiError(error, 'Failed to place order. Please review your cart.'))
      refreshCart()
    } finally {
      setPlacingOrder(false)
    }
  }

  const inputClass = (field) =>
    `h-10 w-full rounded-xl border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
      addressErrors[field]
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
        : 'border-slate-200 focus:border-blue-600 focus:ring-blue-100'
    }`

  if (!cartLoading && cart.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar />
        <main className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <ShoppingBag className="h-8 w-8" />
          </span>
          <h1 className="font-display mt-5 text-2xl font-bold text-slate-900">Your cart is empty</h1>
          <p className="mt-2 text-sm text-slate-500">
            Add products to your cart before proceeding to checkout.
          </p>
          <Link
            to="/products"
            className="mt-6 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Browse Products
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Checkout
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Complete your shipping address and choose Razorpay (test mode) or Cash on Delivery.
          </p>
        </div>

        {orderError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{orderError}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* 1. Shipping Address */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-blue-700" />
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    1. Shipping Address
                  </h2>
                </div>
                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAddressForm((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {showAddressForm ? 'Cancel' : 'Add New Address'}
                  </button>
                )}
              </div>

              {addressesLoading ? (
                <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
                  Loading saved addresses...
                </div>
              ) : (
                addresses.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {addresses.map((addr) => {
                      const selected = selectedAddressId === addr.id
                      return (
                        <div
                          key={addr.id}
                          onClick={() => setSelectedAddressId(addr.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') setSelectedAddressId(addr.id)
                          }}
                          className={`relative cursor-pointer rounded-xl border-2 p-4 transition-colors ${
                            selected
                              ? 'border-blue-700 bg-blue-50/40'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {addr.full_name}
                              </p>
                              {addr.is_default && (
                                <span className="mt-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                                  Default
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              {selected && (
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-700 text-white">
                                  <Check className="h-3 w-3" />
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteAddress(addr.id)
                                }}
                                aria-label="Delete address"
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="mt-2 text-xs text-slate-600">
                            {addr.address_line1}
                            {addr.address_line2 ? `, ${addr.address_line2}` : ''}
                          </p>
                          <p className="text-xs text-slate-600">
                            {addr.city}, {addr.state} {addr.postal_code}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">{addr.phone_number}</p>
                        </div>
                      )
                    })}
                  </div>
                )
              )}

              {showAddressForm && (
                <form
                  onSubmit={handleSaveAddress}
                  noValidate
                  className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    New Shipping Address
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="addr-name" className="mb-1 block text-xs font-semibold text-slate-700">
                        Full Name *
                      </label>
                      <input
                        id="addr-name"
                        type="text"
                        value={addressForm.full_name}
                        onChange={(e) => updateAddressField('full_name', e.target.value)}
                        className={inputClass('full_name')}
                      />
                      {addressErrors.full_name && (
                        <p className="mt-1 text-xs text-rose-600">{addressErrors.full_name}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="addr-phone" className="mb-1 block text-xs font-semibold text-slate-700">
                        Phone Number *
                      </label>
                      <input
                        id="addr-phone"
                        type="tel"
                        value={addressForm.phone_number}
                        onChange={(e) => updateAddressField('phone_number', e.target.value)}
                        placeholder="+1 555-0194"
                        className={inputClass('phone_number')}
                      />
                      {addressErrors.phone_number && (
                        <p className="mt-1 text-xs text-rose-600">{addressErrors.phone_number}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="addr-line1" className="mb-1 block text-xs font-semibold text-slate-700">
                      Address Line 1 *
                    </label>
                    <input
                      id="addr-line1"
                      type="text"
                      value={addressForm.address_line1}
                      onChange={(e) => updateAddressField('address_line1', e.target.value)}
                      placeholder="123 Main Street"
                      className={inputClass('address_line1')}
                    />
                    {addressErrors.address_line1 && (
                      <p className="mt-1 text-xs text-rose-600">{addressErrors.address_line1}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="addr-line2" className="mb-1 block text-xs font-semibold text-slate-700">
                      Address Line 2 <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="addr-line2"
                      type="text"
                      value={addressForm.address_line2}
                      onChange={(e) => updateAddressField('address_line2', e.target.value)}
                      placeholder="Apt, Suite, Building"
                      className={inputClass('address_line2')}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label htmlFor="addr-city" className="mb-1 block text-xs font-semibold text-slate-700">
                        City *
                      </label>
                      <input
                        id="addr-city"
                        type="text"
                        value={addressForm.city}
                        onChange={(e) => updateAddressField('city', e.target.value)}
                        className={inputClass('city')}
                      />
                      {addressErrors.city && (
                        <p className="mt-1 text-xs text-rose-600">{addressErrors.city}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="addr-state" className="mb-1 block text-xs font-semibold text-slate-700">
                        State *
                      </label>
                      <input
                        id="addr-state"
                        type="text"
                        value={addressForm.state}
                        onChange={(e) => updateAddressField('state', e.target.value)}
                        className={inputClass('state')}
                      />
                      {addressErrors.state && (
                        <p className="mt-1 text-xs text-rose-600">{addressErrors.state}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="addr-zip" className="mb-1 block text-xs font-semibold text-slate-700">
                        Postal Code *
                      </label>
                      <input
                        id="addr-zip"
                        type="text"
                        value={addressForm.postal_code}
                        onChange={(e) => updateAddressField('postal_code', e.target.value)}
                        className={inputClass('postal_code')}
                      />
                      {addressErrors.postal_code && (
                        <p className="mt-1 text-xs text-rose-600">{addressErrors.postal_code}</p>
                      )}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={addressForm.is_default}
                      onChange={(e) => updateAddressField('is_default', e.target.checked)}
                      className="h-4 w-4 rounded accent-blue-700"
                    />
                    Set as default shipping address
                  </label>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {savingAddress && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Save Address
                  </button>
                </form>
              )}
            </section>

            {/* 2. Delivery Info */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-3 flex items-center gap-2">
                <Truck className="h-5 w-5 text-blue-700" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Delivery Information
                </h2>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">Express Standard Shipping</span>
                  <span className="font-bold text-emerald-700">
                    {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Estimated arrival: 2–4 business days. Orders over ${freeShippingThreshold} qualify
                  for free express delivery.
                </p>
              </div>
              <div className="mt-4">
                <label htmlFor="order-notes" className="mb-1 block text-xs font-semibold text-slate-700">
                  Delivery Instructions <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Leave at front door, gate code, etc."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </section>

            {/* 3. Payment Method */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-blue-700" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  3. Payment Method
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {PAYMENT_OPTIONS.map(({ id, label, subtitle, icon: Icon }) => {
                  const active = paymentMethod === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPaymentMethod(id)}
                      className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
                        active
                          ? 'border-blue-700 bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                          active ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">{label}</p>
                        <p className="text-[11px] text-slate-500">{subtitle}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">Order Summary</h2>

              <ul className="mt-4 max-h-72 divide-y divide-slate-100 overflow-y-auto pr-1">
                {cart.map(({ id, product, quantity }) => (
                  <li key={id} className="flex gap-3 py-3 first:pt-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-slate-100 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-xs font-semibold text-slate-900">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        Qty: {quantity} × ${product.price.toFixed(2)}
                      </p>
                    </div>
                    <span className="tabular-nums text-xs font-bold text-slate-900">
                      ${(product.price * quantity).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-semibold text-slate-900">
                    ${cartSubtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span className="tabular-nums font-medium text-emerald-700">
                    {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
                  <span>Total Amount</span>
                  <span className="tabular-nums">${cartTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={placingOrder || !selectedAddressId}
                className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {placingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
                {placingOrder
                  ? 'Processing...'
                  : paymentMethod === 'cod'
                    ? 'Place Order (Cash on Delivery)'
                    : 'Pay Securely with Razorpay'}
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Signature &amp; totals verified on server
              </p>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default Checkout
