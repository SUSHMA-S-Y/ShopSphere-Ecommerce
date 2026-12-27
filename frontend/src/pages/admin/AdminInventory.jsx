import { useCallback, useEffect, useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { fetchAdminProducts, updateAdminProduct } from '../../api/admin'
import { extractApiError } from '../../api/errors'
import { useStore } from '../../context/store'
import AdminLayout from '../../components/admin/AdminLayout'
import SearchBar from '../../components/SearchBar'
import Pagination from '../../components/Pagination'

const PAGE_SIZE = 12

function AdminInventory() {
  const { showToast } = useStore()
  const [products, setProducts] = useState([])
  const [drafts, setDrafts] = useState({})
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchAdminProducts({
        page,
        page_size: PAGE_SIZE,
        search: search.trim() || undefined,
        low_stock: lowStockOnly ? true : undefined,
        ordering: 'stock_quantity',
      })
      const list = data.results || []
      setProducts(list)
      setTotal(data.count ?? 0)
      const initial = {}
      list.forEach((p) => {
        initial[p.id] = { stock_quantity: p.stock_quantity, is_available: p.is_available }
      })
      setDrafts(initial)
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load inventory.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, lowStockOnly, showToast])

  useEffect(() => {
    const timer = setTimeout(load, 150)
    return () => clearTimeout(timer)
  }, [load])

  async function handleSave(productId) {
    const draft = drafts[productId]
    if (!draft) return
    setSavingId(productId)
    try {
      await updateAdminProduct(productId, {
        stock_quantity: Math.max(0, Number(draft.stock_quantity)),
        is_available: Boolean(draft.is_available),
      })
      showToast('Inventory updated', 'success')
      load()
    } catch (err) {
      showToast(extractApiError(err, 'Could not update inventory.'))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <AdminLayout
      title="Inventory Management"
      subtitle="Monitor stock levels, identify low-stock SKUs, and adjust quantities quickly."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SearchBar
          id="admin-inv-search"
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search SKU or product name..."
          className="w-full max-w-sm"
        />
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => {
              setLowStockOnly(e.target.checked)
              setPage(1)
            }}
            className="h-4 w-4 rounded accent-blue-700"
          />
          Show low stock only (≤ 5)
        </label>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
            Loading inventory...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Stock Quantity</th>
                  <th className="px-4 py-3">Listed</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const d = drafts[p.id] || {
                    stock_quantity: p.stock_quantity,
                    is_available: p.is_available,
                  }
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.sku}</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          value={d.stock_quantity}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, stock_quantity: e.target.value },
                            }))
                          }
                          className="h-9 w-24 rounded-lg border border-slate-200 px-2.5 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={d.is_available}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...d, is_available: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 rounded accent-blue-700"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleSave(p.id)}
                          disabled={savingId === p.id}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          {savingId === p.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Save className="h-3.5 w-3.5" />
                          )}
                          Save
                        </button>
                      </td>
                    </tr>
                  )
                })}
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

export default AdminInventory
