import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2, Loader2, Package, Truck } from 'lucide-react'
import { fetchOrderById } from '../api/orders'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

function OrderConfirmation() {
  const { id } = useParams()
  const location = useLocation()
  const [order, setOrder] = useState(location.state?.order || null)
  const [loading, setLoading] = useState(!location.state?.order)

  useEffect(() => {
    if (order) return undefined
    let active = true
    fetchOrderById(id)
      .then((data) => {
        if (active) setOrder(data)
      })
      .catch(() => {
        if (active) setOrder(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, order])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
            Loading order confirmation...
          </div>
        ) : !order ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <h1 className="font-display text-2xl font-bold text-slate-900">Order not found</h1>
            <Link
              to="/orders"
              className="mt-5 inline-flex rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              View Order History
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-10">
            <div className="text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-9 w-9" />
              </span>
              <h1 className="font-display mt-4 text-3xl font-extrabold text-slate-900">
                Thank you for your order!
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Order <strong className="font-semibold text-slate-900">{order.order_number}</strong>{' '}
                has been received with status{' '}
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  {order.status_display}
                </span>
              </p>
            </div>

            <div className="mt-8 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Shipping To
                </p>
                {order.shipping_address_snapshot?.full_name ? (
                  <div className="mt-1.5 text-sm text-slate-700">
                    <p className="font-semibold text-slate-900">
                      {order.shipping_address_snapshot.full_name}
                    </p>
                    <p>{order.shipping_address_snapshot.address_line1}</p>
                    <p>
                      {order.shipping_address_snapshot.city},{' '}
                      {order.shipping_address_snapshot.state}{' '}
                      {order.shipping_address_snapshot.postal_code}
                    </p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-sm text-slate-500">Standard shipping address</p>
                )}
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Payment</p>
                {order.payment ? (
                  <div className="mt-1.5 text-sm text-slate-700">
                    <p className="font-semibold text-slate-900">{order.payment.method_display}</p>
                    <p className="text-xs text-slate-500">
                      Status: <span className="font-semibold">{order.payment.status_display}</span>
                    </p>
                    {order.payment.transaction_id && (
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Ref: {order.payment.transaction_id}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-1.5 text-sm text-slate-500">—</p>
                )}
              </div>
            </div>

            <div className="mt-6">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Order Items
              </p>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">{item.product_name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Qty {item.quantity} × ${item.unit_price}
                      </p>
                    </div>
                    <span className="tabular-nums font-bold text-slate-900">${item.subtotal}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 space-y-1.5 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal (list price)</span>
                <span className="tabular-nums">${order.subtotal}</span>
              </div>
              {Number(order.discount_total) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discounts</span>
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
                <span>Total Paid / Due</span>
                <span className="tabular-nums">${order.total_amount}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={`/orders/${order.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Truck className="h-4 w-4" />
                Track Order
              </Link>
              <Link
                to="/products"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Package className="h-4 w-4" />
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default OrderConfirmation
