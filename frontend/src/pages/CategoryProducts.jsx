import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Dumbbell,
  Home,
  Laptop,
  Loader2,
  RefreshCw,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Watch,
  X,
} from 'lucide-react'
import { extractApiError } from '../api/errors'
import { fetchProducts } from '../api/products'
import { useStore } from '../context/store'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SearchBar from '../components/SearchBar'
import ProductFilters from '../components/ProductFilters'
import ProductGrid from '../components/ProductGrid'
import Pagination from '../components/Pagination'

const ITEMS_PER_PAGE = 6

const ICON_MAP = {
  Laptop,
  Shirt,
  Smartphone,
  Home,
  Sparkles,
  Dumbbell,
  BookOpen,
  Watch,
}

const SORT_OPTIONS = [
  { label: 'Newest Arrivals', value: '-created_at' },
  { label: 'Price: Low to High', value: 'price' },
  { label: 'Price: High to Low', value: '-price' },
  { label: 'Name: A–Z', value: 'name' },
]

function CategoryProducts() {
  const { slug } = useParams()
  const { categories, categoriesLoading } = useStore()
  const category = categories.find((item) => item.slug === slug)

  const [searchQuery, setSearchQuery] = useState('')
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

  const [prevSlug, setPrevSlug] = useState(slug)
  if (slug !== prevSlug) {
    setPrevSlug(slug)
    setSearchQuery('')
    setMinPrice('')
    setMaxPrice('')
    setInStockOnly(false)
    setSortBy('-created_at')
    setCurrentPage(1)
  }

  const loadCategoryProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {
        category: slug,
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
        ordering: sortBy,
      }
      if (searchQuery.trim()) params.search = searchQuery.trim()
      if (minPrice !== '') params.min_price = minPrice
      if (maxPrice !== '') params.max_price = maxPrice
      if (inStockOnly) params.in_stock = true

      const data = await fetchProducts(params)
      setProducts(data.results)
      setTotalCount(data.count)
    } catch (err) {
      setError(extractApiError(err, 'Failed to load category products.'))
    } finally {
      setLoading(false)
    }
  }, [slug, searchQuery, minPrice, maxPrice, inStockOnly, sortBy, currentPage])

  useEffect(() => {
    const timer = setTimeout(loadCategoryProducts, 150)
    return () => clearTimeout(timer)
  }, [loadCategoryProducts])

  if (!categoriesLoading && !category) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar />
        <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
          <h1 className="font-display text-3xl font-bold text-slate-900">Category not found</h1>
          <p className="mt-2 text-sm text-slate-600">
            The department you tried to browse does not exist. Explore all products instead.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse All Products
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  const Icon = ICON_MAP[category?.icon] || Laptop
  const categoryName = category?.name || slug

  function resetFilters() {
    setSearchQuery('')
    setMinPrice('')
    setMaxPrice('')
    setInStockOnly(false)
    setSortBy('-created_at')
    setCurrentPage(1)
  }

  const filtersNode = (
    <ProductFilters
      showCategories={false}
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
      onReset={resetFilters}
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
          <Link to="/products" className="hover:text-blue-700">
            Products
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-slate-900">{categoryName}</span>
        </nav>

        <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <Icon className="h-3.5 w-3.5" />
                <span>Department · {category?.itemCount || ''}</span>
              </div>
              <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                {categoryName}
              </h1>
              {category?.tagline && <p className="mt-2 text-sm text-slate-600">{category.tagline}</p>}
            </div>

            {category?.image && (
              <img
                src={category.image}
                alt={categoryName}
                className="h-36 w-full rounded-xl border border-slate-200 bg-slate-100 object-cover md:h-40 md:w-56"
              />
            )}
          </div>
        </section>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {categories.map((item) => (
            <Link
              key={item.id}
              to={`/category/${item.slug}`}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                item.slug === slug
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>

        <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            {loading ? (
              'Loading...'
            ) : (
              <>
                Showing <span className="font-semibold text-slate-900">{totalCount}</span> item
                {totalCount === 1 ? '' : 's'} in {categoryName}
              </>
            )}
          </p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <SearchBar
              id="category-search"
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val)
                setCurrentPage(1)
              }}
              placeholder={`Search in ${categoryName}...`}
              className="w-full sm:w-64"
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
                aria-label="Sort category products"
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

        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="hidden h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-3 lg:block">
            {filtersNode}
          </aside>

          <section className="lg:col-span-9">
            {loading ? (
              <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
                  <span>Loading {categoryName}...</span>
                </div>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-14 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
                <p className="mt-2 text-sm text-rose-700">{error}</p>
                <button
                  type="button"
                  onClick={loadCategoryProducts}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </button>
              </div>
            ) : (
              <>
                <ProductGrid
                  products={products}
                  columns={3}
                  emptyTitle={`No products found in ${categoryName}`}
                  emptyMessage="Try clearing your search or widening your price range."
                  onResetFilters={resetFilters}
                />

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

export default CategoryProducts
