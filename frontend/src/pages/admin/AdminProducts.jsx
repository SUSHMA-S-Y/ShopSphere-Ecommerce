import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { deleteAdminProduct, fetchAdminProducts } from '../../api/admin'
import { extractApiError } from '../../api/errors'
import { useStore } from '../../context/store'
import AdminLayout from '../../components/admin/AdminLayout'
import SearchBar from '../../components/SearchBar'
import Pagination from '../../components/Pagination'

const PAGE_SIZE = 10

function AdminProducts() {
  const { showToast } = useStore()
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchAdminProducts({
        page,
        page_size: PAGE_SIZE,
        search: search.trim() || undefined,
      })
      setProducts(data.results || [])
      setTotal(data.count ?? 0)
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load products.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, showToast])

  useEffect(() => {
    const timer = setTimeout(load, 150)
    return () => clearTimeout(timer)
  }, [load])

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
    try {
      await deleteAdminProduct(product.id)
      showToast('Product deleted', 'success')
      load()
    } catch (err) {
      showToast(extractApiError(err, 'Cannot delete product (may be linked to existing orders).'))
    }
  }

  return (
    <AdminLayout
      title="Product Management"
      subtitle={`${total} product${total === 1 ? '' : 's'} in catalog`}
      actions={
        <Link
          to="/admin/products/new"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      }
    >
      <div className="mb-4 max-w-sm">
        <SearchBar
          id="admin-product-search"
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search products by name or SKU..."
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">No products found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.primary_image || '/images/hero-electronics.jpg'}
                          alt={product.name}
                          className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{product.name}</p>
                          <p className="text-xs text-slate-500">{product.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{product.sku}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{product.category_name}</td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="font-semibold text-slate-900">${product.final_price}</span>
                      {product.discount_price && (
                        <span className="ml-1.5 text-xs text-slate-400 line-through">
                          ${product.price}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-semibold">
                      <span
                        className={
                          product.stock_quantity === 0
                            ? 'text-rose-600'
                            : product.stock_quantity <= 5
                              ? 'text-amber-700'
                              : 'text-slate-900'
                        }
                      >
                        {product.stock_quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          product.is_available
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {product.is_available ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          to={`/admin/products/${product.id}/edit`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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

export default AdminProducts
