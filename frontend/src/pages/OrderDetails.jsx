import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  Truck,
  XCircle,
} from 'lucide-react'
import { extractApiError } from '../api/errors'
import { cancelOrder, fetchOrderById } from '../api/orders'
import {
  createRazorpayOrder,
  loadRazorpayScript,
  reportPaymentFailure,
  verifyRazorpayPayment,
} from '../api/payments'
import { useStore } from '../context/store'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const TRACKING_STEPS = [
  { key: 'pending', label: 'Order Placed', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'processing', label: 'Processing', icon: Package },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Check },
]

function OrderDetails() {
  const { id } = useParams()
  const { showToast } = useStore()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [retryingPayment, setRetryingPayment] = useState(false)

  useEffect(() => {
    let active = true
    fetchOrderById(id)
      .then((data) => {
        if (active) {
          setOrder(data)
          setError('')
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Order not found or access denied.'))
          setOrder(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  async function handleCancelOrder() {
    if (!order || !order.can_cancel || cancelling) return
    setCancelling(true)
    try {
      const updated = await cancelOrder(order.id)
      setOrder(updated)
      showToast('Order cancelled and stock restored.', 'success')
    } catch (err) {
      showToast(extractApiError(err, 'Unable to cancel order.'))
    } finally {
      setCancelling(false)
    }
  }

  async function handleRetryPayment() {
    if (!order || retryingPayment) return
    setRetryingPayment(true)
    try {
      const loaded = await loadRazorpayScript()
      if (!loaded) {
        showToast('Could not load Razorpay Checkout SDK.')
        return
      }
      const rzpData = await createRazorpayOrder(order.id)
      let handled = false

      const rzp = new window.Razorpay({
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
            const verified = await verifyRazorpayPayment({
              order_id: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            setOrder(verified.order)
            showToast('Payment verified! Order confirmed.', 'success')
          } catch (err) {
            showToast(extractApiError(err, 'Payment verification failed.'))
          }
        },
        modal: {
          ondismiss: async () => {
            if (handled) return
            handled = true
            try {
              const res = await reportPaymentFailure({
                order_id: order.id,
                razorpay_order_id: rzpData.razorpay_order_id,
                reason: 'Payment cancelled by customer.',
                cancelled: true,
              })
              if (res.order) setOrder(res.order)
            } catch {
              // Non-blocking
            }
          },
        },
      })

      rzp.on('payment.failed', async (response) => {
        if (handled) return
        handled = true
        try {
          const res = await reportPaymentFailure({
            order_id: order.id,
            razorpay_order_id: rzpData.razorpay_order_id,
            reason: response.error?.description || 'Payment failed.',
            code: response.error?.code || '',
            cancelled: false,
          })
          if (res.order) setOrder(res.order)
        } catch {
          // Non-blocking
        }
        showToast(response.error?.description || 'Payment failed.')
      })

      rzp.open()
    } catch (err) {
      showToast(extractApiError(err, 'Unable to start Razorpay payment.'))
    } finally {
      setRetryingPayment(false)
    }
  }

  const isTerminated = order?.status === 'cancelled' || order?.status === 'refunded'
  const canPayOnline = Boolean(
    order &&
      order.status === 'pending' &&
      order.payment &&
      order.payment.method !== 'cod' &&
      order.payment.status !== 'completed',
  )
  const currentStepIdx = order
    ? TRACKING_STEPS.findIndex((step) => step.key === order.status)
    : -1

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/orders"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Orders
        </Link>

        {loading ? (
          <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
              Loading order details...
            </div>
          </div>
        ) : error || !order ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-14 text-center">
            <AlertCircle className="mx-auto h-9 w-9 text-rose-600" />
            <h1 className="font-display mt-3 text-xl font-bold text-slate-900">
              Unable to view order
            </h1>
            <p className="mt-1 text-sm text-rose-700">{error || 'Order not found.'}</p>
            <Link
              to="/orders"
              className="mt-5 inline-flex rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Return to Orders
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header */}
            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Order {order.order_number}
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Placed on {new Date(order.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    isTerminated
                      ? 'bg-rose-50 text-rose-700'
                      : order.status === 'delivered'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  {order.status_display}
                </span>

                {canPayOnline && (
                  <button
                    type="button"
                    onClick={handleRetryPayment}
                    disabled={retryingPayment}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                  >
                    {retryingPayment ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CreditCard className="h-3.5 w-3.5" />
                    )}
                    {order.payment?.status === 'failed' || order.payment?.status === 'cancelled'
                      ? 'Retry Payment'
                      : 'Pay Now'}
                  </button>
                )}

                {order.can_cancel && (
                  <button
                    type="button"
                    onClick={handleCancelOrder}
                    disabled={cancelling}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    {cancelling ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    Cancel Order
                  </button>
                )}
              </div>
            </section>

            {/* Order Tracking Interface */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">Order Tracking</h2>

              {isTerminated ? (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                  <div>
                    <p className="font-semibold">This order has been {order.status_display.toLowerCase()}.</p>
                    <p className="text-xs text-rose-700">
                      Reserved inventory has been restored automatically.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-5 sm:gap-2">
                  {TRACKING_STEPS.map((step, index) => {
                    const Icon = step.icon
                    const completed = index <= currentStepIdx
                    const isCurrent = index === currentStepIdx
                    return (
                      <div key={step.key} className="relative flex items-center gap-3 sm:flex-col sm:text-center">
                        <span
                          className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                            completed
                              ? isCurrent
                                ? 'border-blue-700 bg-blue-700 text-white ring-4 ring-blue-100'
                                : 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-200 bg-white text-slate-400'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            completed ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Address & Payment */}
            <div className="grid gap-6 md:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-3 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-blue-700" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Shipping Address
                  </h2>
                </div>
                {order.shipping_address_snapshot?.full_name ? (
                  <div className="text-sm leading-relaxed text-slate-600">
                    <p className="font-semibold text-slate-900">
                      {order.shipping_address_snapshot.full_name}
                    </p>
                    <p>{order.shipping_address_snapshot.address_line1}</p>
                    {order.shipping_address_snapshot.address_line2 && (
                      <p>{order.shipping_address_snapshot.address_line2}</p>
                    )}
                    <p>
                      {order.shipping_address_snapshot.city},{' '}
                      {order.shipping_address_snapshot.state}{' '}
                      {order.shipping_address_snapshot.postal_code}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {order.shipping_address_snapshot.phone_number}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No shipping address snapshot stored.</p>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-3 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-blue-700" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Payment Information
                  </h2>
                </div>
                {order.payment ? (
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Method</dt>
                      <dd className="font-semibold text-slate-900">
                        {order.payment.method_display}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Status</dt>
                      <dd className="font-semibold text-slate-900">
                        {order.payment.status_display}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Amount</dt>
                      <dd className="tabular-nums font-semibold text-slate-900">
                        {order.payment.currency} {order.payment.amount}
                      </dd>
                    </div>
                    {(order.payment.razorpay_payment_id || order.payment.transaction_id) && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Transaction ID</dt>
                        <dd className="truncate font-mono text-xs text-slate-700">
                          {order.payment.razorpay_payment_id || order.payment.transaction_id}
                        </dd>
                      </div>
                    )}
                    {order.payment.failure_reason && (
                      <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        {order.payment.failure_reason}
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className="text-sm text-slate-500">No payment record found.</p>
                )}
              </section>
            </div>

            {/* Items & Totals */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display mb-4 text-base font-bold text-slate-900">
                Items Ordered
              </h2>
              <ul className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <div>
                      <Link
                        to={`/products/${item.product_id}`}
                        className="font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {item.product_name}
                      </Link>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Qty: {item.quantity} × ${item.unit_price} (price snapshot)
                      </p>
                    </div>
                    <span className="tabular-nums font-bold text-slate-900">${item.subtotal}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">${order.subtotal}</span>
                </div>
                {Number(order.discount_total) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="tabular-nums">-${order.discount_total}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {Number(order.shipping_fee) === 0 ? 'Free' : `$${order.shipping_fee}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900">
                  <span>Total Amount</span>
                  <span className="tabular-nums">${order.total_amount}</span>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default OrderDetails
