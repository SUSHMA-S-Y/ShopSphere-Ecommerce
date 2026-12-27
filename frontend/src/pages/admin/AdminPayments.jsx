import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { fetchAdminPayments } from '../../api/admin'
import { extractApiError } from '../../api/errors'
import { useStore } from '../../context/store'
import AdminLayout from '../../components/admin/AdminLayout'
import SearchBar from '../../components/SearchBar'
import Pagination from '../../components/Pagination'

const PAGE_SIZE = 12

const PAY_BADGE = {
  completed: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-800',
  processing: 'bg-blue-50 text-blue-700',
  failed: 'bg-rose-50 text-rose-700',
  cancelled: 'bg-slate-100 text-slate-600',
  refunded: 'bg-indigo-50 text-indigo-700',
}

function AdminPayments() {
  const { showToast } = useStore()
  const [payments, setPayments] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchAdminPayments({
        page,
        page_size: PAGE_SIZE,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      })
      setPayments(data.results || [])
      setTotal(data.count ?? 0)
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load payments.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, showToast])

  useEffect(() => {
    const timer = setTimeout(load, 150)
    return () => clearTimeout(timer)
  }, [load])

  return (
    <AdminLayout
      title="Payment Management"
      subtitle={`${total} payment record${total === 1 ? '' : 's'}`}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id="admin-pay-search"
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search order #, email, or Razorpay ID..."
          className="w-full max-w-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
        >
          <option value="">All Statuses</option>
          {['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'].map((st) => (
            <option key={st} value={st}>
              {st.charAt(0).toUpperCase() + st.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
            Loading payments...
          </div>
        ) : payments.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{p.order_number}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.customer_email}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {p.method_display}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-bold text-slate-900">
                      {p.currency} {p.amount}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          PAY_BADGE[p.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.status_display}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                      {p.razorpay_payment_id || p.razorpay_order_id || p.transaction_id || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        currentPage={page}
        totalItems={total}
        itemsPerPage={PAGE_SIZE}
        onPageChange={setPage}
      />
    </AdminLayout>
  )
}

export default AdminPayments
