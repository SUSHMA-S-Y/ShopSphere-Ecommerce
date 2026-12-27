import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ChevronRight, Loader2, Package, RefreshCw } from 'lucide-react'
import { extractApiError } from '../api/errors'
import { fetchOrders } from '../api/orders'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const STATUS_BADGE_MAP = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  shipped: 'bg-sky-50 text-sky-700 border-sky-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  refunded: 'bg-slate-100 text-slate-700 border-slate-200',
}

function OrderHistory() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchOrders({ page_size: 25 })
      setOrders(data.results)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your order history.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchOrders({ page_size: 25 })
      .then((data) => {
        if (active) setOrders(data.results)
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load your order history.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Orders
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track active shipments, inspect receipts, and manage eligible cancellations.
            </p>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            Continue Shopping
          </Link>
        </div>

        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
              Loading your orders...
            </div>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
            <p className="mt-2 text-sm text-rose-700">{error}</p>
            <button
              type="button"
              onClick={loadOrders}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Package className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">No orders yet</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Once you place an order, you can track delivery progress and review receipts here.
            </p>
            <Link
              to="/products"
              className="mt-5 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0)
              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                      <div>
                        <span className="block text-slate-400">Order</span>
                        <span className="font-bold text-slate-900">{order.order_number}</span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Placed On</span>
                        <span className="font-medium text-slate-700 tabular-nums">
                          {new Date(order.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Items</span>
                        <span className="font-medium text-slate-700 tabular-nums">{itemCount}</span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Total</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          ${order.total_amount}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGE_MAP[order.status] || STATUS_BADGE_MAP.pending
                        }`}
                      >
                        {order.status_display}
                      </span>
                      <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        View &amp; Track
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {order.items.slice(0, 4).map((item) => (
                      <span
                        key={item.id}
                        className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                      >
                        {item.quantity} × {item.product_name}
                      </span>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default OrderHistory
