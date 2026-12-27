import { RotateCcw, Star } from 'lucide-react'
import { useStore } from '../context/store'

const RATING_OPTIONS = [4.8, 4.5, 4.0, 0]

function ProductFilters({
  selectedCategory = 'all',
  onCategoryChange,
  showCategories = true,
  minPrice,
  maxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  minRating = 0,
  onMinRatingChange,
  inStockOnly = false,
  onInStockChange,
  onReset,
}) {
  const { categories } = useStore()
  const totalProducts = categories.reduce((sum, cat) => sum + (cat.productCount || 0), 0)

  return (
    <div className="space-y-6">
      {showCategories && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Category</h3>
          <div className="mt-3 space-y-1">
            <button
              type="button"
              onClick={() => onCategoryChange?.('all')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-blue-50 font-semibold text-blue-700'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>All Categories</span>
              <span className="tabular-nums text-xs text-slate-400">{totalProducts}</span>
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => onCategoryChange?.(category.slug)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  selectedCategory === category.slug
                    ? 'bg-blue-50 font-semibold text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{category.name}</span>
                <span className="tabular-nums text-xs text-slate-400">
                  {category.productCount ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range Inputs */}
      <div className={showCategories ? 'border-t border-slate-200 pt-5' : ''}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Price Range</h3>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="filter-min-price" className="mb-1 block text-[11px] font-medium text-slate-500">
              Min ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="10"
              value={minPrice}
              onChange={(e) => onMinPriceChange(e.target.value)}
              placeholder="0"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-[11px] font-medium text-slate-500">
              Max ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="10"
              value={maxPrice}
              onChange={(e) => onMaxPriceChange(e.target.value)}
              placeholder="1500"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {[
            { label: 'Under $100', min: '', max: '100' },
            { label: '$100–$300', min: '100', max: '300' },
            { label: '$300+', min: '300', max: '' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                onMinPriceChange(preset.min)
                onMaxPriceChange(preset.max)
              }}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-slate-200 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Availability</h3>
        <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => onInStockChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-blue-700"
          />
          <span>In stock only</span>
        </label>
      </div>

      {/* Rating Filter */}
      {onMinRatingChange && (
        <div className="border-t border-slate-200 pt-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Rating</h3>
          <div className="space-y-1">
            {RATING_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onMinRatingChange(value)}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  minRating === value
                    ? 'bg-blue-50 font-semibold text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {value === 0 ? (
                  'All Ratings'
                ) : (
                  <>
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{value.toFixed(1)}+ Stars</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clear Filters */}
      <button
        type="button"
        onClick={onReset}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset All Filters
      </button>
    </div>
  )
}

export default ProductFilters
