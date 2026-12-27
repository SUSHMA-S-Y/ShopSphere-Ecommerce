import { PackageSearch } from 'lucide-react'
import ProductCard from './ProductCard'

const GRID_CLASS_MAP = {
  3: 'grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-3',
  4: 'grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4',
}

function ProductGrid({
  products = [],
  columns = 3,
  showProgress = false,
  emptyTitle = 'No matching products found',
  emptyMessage = 'Try adjusting your search query, price range, or active filters.',
  onResetFilters,
}) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <PackageSearch className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">{emptyTitle}</h2>
        <p className="mt-1 max-w-sm text-sm text-slate-500">{emptyMessage}</p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
          >
            Clear Filters
          </button>
        )}
      </div>
    )
  }

  return (
    <div className={`grid ${GRID_CLASS_MAP[columns] || GRID_CLASS_MAP[3]}`}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} showProgress={showProgress} />
      ))}
    </div>
  )
}

export default ProductGrid
