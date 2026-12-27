import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import ProductCard from './ProductCard'

function ProductSection({
  id,
  eyebrow,
  title,
  subtitle,
  products,
  viewAllHref = '/products',
  viewAllLabel = 'View All',
  surface = 'white',
  tabs,
  activeTab,
  onTabChange,
}) {
  const bgClass = surface === 'slate' ? 'bg-slate-50 border-y border-slate-200/80' : 'bg-white'

  return (
    <section id={id} className={`${bgClass} py-12 sm:py-16`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            {eyebrow && (
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                {eyebrow}
              </p>
            )}
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h2>
            {subtitle && <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>}
          </div>

          <Link
            to={viewAllHref}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-800"
          >
            {viewAllLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Optional Category Filter Tabs */}
        {tabs && tabs.length > 0 && (
          <div className="no-scrollbar mb-7 flex gap-2 overflow-x-auto pb-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.value
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onTabChange(tab.value)}
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        )}

        {products.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-600">
              No products in this filter right now.
            </p>
            {onTabChange && (
              <button
                type="button"
                onClick={() => onTabChange('all')}
                className="mt-3 text-xs font-semibold text-blue-700 hover:underline"
              >
                Show all items
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export default ProductSection
