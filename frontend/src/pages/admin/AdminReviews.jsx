import { useCallback, useEffect, useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { deleteAdminReview, fetchAdminReviews } from '../../api/admin'
import { extractApiError } from '../../api/errors'
import { useStore } from '../../context/store'
import AdminLayout from '../../components/admin/AdminLayout'
import SearchBar from '../../components/SearchBar'
import RatingStars from '../../components/RatingStars'
import Pagination from '../../components/Pagination'

const PAGE_SIZE = 12

function AdminReviews() {
  const { showToast } = useStore()
  const [reviews, setReviews] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchAdminReviews({
        page,
        page_size: PAGE_SIZE,
        search: search.trim() || undefined,
        rating: ratingFilter || undefined,
      })
      setReviews(data.results || [])
      setTotal(data.count ?? 0)
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load reviews.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, ratingFilter, showToast])

  useEffect(() => {
    const timer = setTimeout(load, 150)
    return () => clearTimeout(timer)
  }, [load])

  async function handleDelete(review) {
    if (!window.confirm('Delete this review?')) return
    try {
      await deleteAdminReview(review.id)
      showToast('Review deleted', 'success')
      load()
    } catch (err) {
      showToast(extractApiError(err, 'Could not delete review.'))
    }
  }

  return (
    <AdminLayout
      title="Review Management"
      subtitle={`${total} customer review${total === 1 ? '' : 's'}`}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id="admin-rev-search"
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Search product, author, or text..."
          className="w-full max-w-sm"
        />
        <select
          value={ratingFilter}
          onChange={(e) => {
            setRatingFilter(e.target.value)
            setPage(1)
          }}
          className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
        >
          <option value="">All Ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={r}>
              {r} Stars
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">No reviews submitted yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reviews.map((rev) => (
              <article key={rev.id} className="flex items-start justify-between gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars rating={rev.rating} size="sm" />
                    <span className="text-xs font-bold text-slate-900">{rev.product_name}</span>
                    <span className="text-xs text-slate-500">by {rev.user_name}</span>
                    {rev.is_verified_purchase && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Verified
                      </span>
                    )}
                  </div>
                  {rev.title && (
                    <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{rev.title}</h3>
                  )}
                  {rev.comment && <p className="mt-1 text-sm text-slate-600">{rev.comment}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(rev)}
                  aria-label="Delete review"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </article>
            ))}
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

export default AdminReviews
