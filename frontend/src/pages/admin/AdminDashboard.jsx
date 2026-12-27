import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  Loader2,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fetchDashboardAnalytics } from '../../api/admin'
import { extractApiError } from '../../api/errors'
import AdminLayout from '../../components/admin/AdminLayout'

function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchDashboardAnalytics()
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load dashboard analytics.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const kpis = data
    ? [
        {
          label: 'Total Revenue',
          value: `$${Number(data.total_revenue).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`,
          icon: DollarSign,
          tone: 'bg-emerald-50 text-emerald-700',
        },
        {
          label: 'Total Orders',
          value: data.total_orders.toLocaleString(),
          icon: ShoppingBag,
          tone: 'bg-blue-50 text-blue-700',
        },
        {
          label: 'Total Customers',
          value: data.total_customers.toLocaleString(),
          icon: Users,
          tone: 'bg-indigo-50 text-indigo-700',
        },
        {
          label: 'Total Products',
          value: data.total_products.toLocaleString(),
          icon: Package,
          tone: 'bg-amber-50 text-amber-700',
        },
      ]
    : []

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle="Live sales performance, inventory alerts, and recent store activity."
      actions={
        <Link
          to="/admin/products/new"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800"
        >
          + Add Product
        </Link>
      }
    >
      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
          Loading analytics...
        </div>
      ) : error || !data ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700">
          {error || 'No analytics data available.'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map(({ label, value, icon: Icon, tone }) => (
              <div
                key={label}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {label}
                  </p>
                  <p className="font-display tabular-nums mt-1.5 text-2xl font-extrabold text-slate-900">
                    {value}
                  </p>
                </div>
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
              </div>
            ))}
          </div>

          {/* Monthly Sales Chart + Best Sellers */}
          <div className="grid gap-6 xl:grid-cols-12">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Monthly Sales Revenue
                  </h2>
                  <p className="text-xs text-slate-500">Last 6 months (excluding cancelled orders)</p>
                </div>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthly_sales} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip
                      formatter={(val) => [`$${Number(val).toFixed(2)}`, 'Revenue']}
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Best-Selling Products
              </h2>
              <p className="mb-4 text-xs text-slate-500">Ranked by units sold</p>
              {data.best_selling_products.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  No sales recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.best_selling_products.map((item, idx) => (
                    <li
                      key={item.product_id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {idx + 1}. {item.name}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {item.units_sold} sold
                        </p>
                      </div>
                      <span className="tabular-nums text-sm font-bold text-emerald-700">
                        ${Number(item.revenue).toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Recent Orders + Low Stock Alerts */}
          <div className="grid gap-6 xl:grid-cols-12">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">Recent Orders</h2>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {data.recent_orders.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No orders placed yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-2.5 pr-4">Order</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 pr-4">Total</th>
                        <th className="py-2.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.recent_orders.map((order) => (
                        <tr key={order.id}>
                          <td className="py-3 pr-4 font-semibold text-slate-900">
                            <Link to={`/orders/${order.id}`} className="hover:text-blue-700">
                              {order.order_number}
                            </Link>
                          </td>
                          <td className="py-3 pr-4">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                              {order.status_display}
                            </span>
                          </td>
                          <td className="tabular-nums py-3 pr-4 font-semibold text-slate-900">
                            ${order.total_amount}
                          </td>
                          <td className="py-3 text-xs text-slate-500 tabular-nums">
                            {new Date(order.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Low-Stock Products
                  </h2>
                </div>
                <Link
                  to="/admin/inventory"
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Manage
                </Link>
              </div>
              {data.low_stock_products.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  All products are well stocked.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.low_stock_products.map((product) => (
                    <li
                      key={product.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-slate-500">SKU: {product.sku}</p>
                      </div>
                      <span
                        className={`tabular-nums rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          product.stock_quantity === 0
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {product.stock_quantity === 0
                          ? 'Out of stock'
                          : `${product.stock_quantity} left`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminDashboard
