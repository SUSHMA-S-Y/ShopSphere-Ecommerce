import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertCircle, ChevronRight, Loader2, RefreshCw, SlidersHorizontal, X } from 'lucide-react'
import { extractApiError } from '../api/errors'
import { fetchProducts } from '../api/products'
import { useStore } from '../context/store'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SearchBar from '../components/SearchBar'
import ProductFilters from '../components/ProductFilters'
import ProductGrid from '../components/ProductGrid'
import Pagination from '../components/Pagination'

const ITEMS_PER_PAGE = 8

const SORT_OPTIONS = [
  { label: 'Newest Arrivals', value: '-created_at' },
  { label: 'Price: Low to High', value: 'price' },
  { label: 'Price: High to Low', value: '-price' },
  { label: 'Name: A–Z', value: 'name' },
]

function Products() {
  const { categories } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategory = searchParams.get('category') || 'all'
  const initialQuery = searchParams.get('q') || ''

  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortBy, setSortBy] = useState('-created_at')
  const [currentPage, setCurrentPage] = useState(1)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [products, setProducts] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Sync URL query changes from navbar search
  const [prevUrlQuery, setPrevUrlQuery] = useState(initialQuery)
  if (initialQuery !== prevUrlQuery) {
    setPrevUrlQuery(initialQuery)
    setSearchQuery(initialQuery)
    setCurrentPage(1)
  }

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
        ordering: sortBy,
      }
      if (activeCategory !== 'all') params.category = activeCategory
      if (searchQuery.trim()) params.search = searchQuery.trim()
      if (minPrice !== '') params.min_price = minPrice
      if (maxPrice !== '') params.max_price = maxPrice
      if (inStockOnly) params.in_stock = true

      const data = await fetchProducts(params)
      setProducts(data.results)
      setTotalCount(data.count)
    } catch (err) {
      setError(extractApiError(err, 'Failed to load products.'))
    } finally {
      setLoading(false)
    }
  }, [activeCategory, searchQuery, minPrice, maxPrice, inStockOnly, sortBy, currentPage])

  useEffect(() => {
    const timer = setTimeout(loadProducts, 150)
    return () => clearTimeout(timer)
  }, [loadProducts])

  const activeCategoryObj = categories.find((cat) => cat.slug === activeCategory)

  function handleCategoryChange(slug) {
    const next = new URLSearchParams(searchParams)
    if (slug === 'all') next.delete('category')
    else next.set('category', slug)
    setSearchParams(next)
    setCurrentPage(1)
    setMobileFiltersOpen(false)
  }

  function handleSearchChange(value) {
    setSearchQuery(value)
    setCurrentPage(1)
    const next = new URLSearchParams(searchParams)
    if (value.trim()) next.set('q', value)
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  function resetAllFilters() {
    setSearchQuery('')
    setMinPrice('')
    setMaxPrice('')
    setInStockOnly(false)
    setSortBy('-created_at')
    setCurrentPage(1)
    setSearchParams({})
  }

  const pageHeading = activeCategoryObj ? activeCategoryObj.name : 'All Products'

  const activeChips = []
  if (activeCategoryObj) {
    activeChips.push({
      key: 'category',
      label: `Category: ${activeCategoryObj.name}`,
      onRemove: () => handleCategoryChange('all'),
    })
  }
  if (searchQuery.trim()) {
    activeChips.push({
      key: 'search',
      label: `Search: “${searchQuery.trim()}”`,
      onRemove: () => handleSearchChange(''),
    })
  }
  if (minPrice !== '') {
    activeChips.push({
      key: 'minPrice',
      label: `Min: $${minPrice}`,
      onRemove: () => {
        setMinPrice('')
        setCurrentPage(1)
      },
    })
  }
  if (maxPrice !== '') {
    activeChips.push({
      key: 'maxPrice',
      label: `Max: $${maxPrice}`,
      onRemove: () => {
        setMaxPrice('')
        setCurrentPage(1)
      },
    })
  }
  if (inStockOnly) {
    activeChips.push({
      key: 'inStock',
      label: 'In Stock Only',
      onRemove: () => {
        setInStockOnly(false)
        setCurrentPage(1)
      },
    })
  }

  const filtersNode = (
    <ProductFilters
      selectedCategory={activeCategory}
      onCategoryChange={handleCategoryChange}
      showCategories
      minPrice={minPrice}
      maxPrice={maxPrice}
      onMinPriceChange={(val) => {
        setMinPrice(val)
        setCurrentPage(1)
      }}
      onMaxPriceChange={(val) => {
        setMaxPrice(val)
        setCurrentPage(1)
      }}
      inStockOnly={inStockOnly}
      onInStockChange={(val) => {
        setInStockOnly(val)
        setCurrentPage(1)
      }}
      onReset={resetAllFilters}
    />
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
          <Link to="/" className="hover:text-blue-700">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-slate-900">{pageHeading}</span>
        </nav>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                {pageHeading}
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {loading ? 'Loading...' : `${totalCount} product${totalCount === 1 ? '' : 's'} available`}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <SearchBar
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Search products by name..."
                className="w-full sm:w-72"
              />

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                </button>

                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value)
                    setCurrentPage(1)
                  }}
                  aria-label="Sort products"
                  className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-0 text-xs font-semibold leading-[2.75rem] text-slate-700 focus:border-blue-600 focus:outline-none sm:flex-none"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      Sort: {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="hidden h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-3 lg:block">
            {filtersNode}
          </aside>

          <section className="lg:col-span-9">
            {loading ? (
              <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
                  <span>Loading products...</span>
                </div>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-14 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
                <h2 className="mt-3 text-lg font-semibold text-slate-900">Could not load products</h2>
                <p className="mt-1 text-sm text-rose-700">{error}</p>
                <button
                  type="button"
                  onClick={loadProducts}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </button>
              </div>
            ) : (
              <>
                <ProductGrid products={products} columns={3} onResetFilters={resetAllFilters} />
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalCount}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={setCurrentPage}
                />
              </>
            )}
          </section>
        </div>
      </main>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/45"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filtersNode}
          </div>
        </div>
      )}

      <Footer />
    </div>
  )
}

export default Products
