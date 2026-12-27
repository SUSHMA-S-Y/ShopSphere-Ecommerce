import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Eye, Heart, ShoppingCart } from 'lucide-react'
import { useStore } from '../context/store'
import RatingStars from './RatingStars'

const BADGE_STYLES = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
}

function getAvailability(product) {
  if (product.inStock === false || product.stockCount === 0) {
    return { label: 'Out of Stock', className: 'text-rose-600' }
  }
  if (typeof product.stockCount === 'number' && product.stockCount <= 5) {
    return { label: `Only ${product.stockCount} left`, className: 'text-amber-700' }
  }
  return { label: 'In Stock', className: 'text-emerald-700' }
}

function ProductCard({ product, showProgress = false }) {
  const { addToCart, toggleWishlist, isInWishlist, setQuickViewProduct } = useStore()
  const [justAdded, setJustAdded] = useState(false)

  const wished = isInWishlist(product.id)
  const isOutOfStock = product.inStock === false || product.stockCount === 0
  const availability = getAvailability(product)
  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0

  function handleAdd(event) {
    event.preventDefault()
    event.stopPropagation()
    if (isOutOfStock) return
    addToCart(product, 1)
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1200)
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg">
      {/* Product Image Area */}
      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
        <Link to={`/products/${product.id}`} className="block h-full w-full">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
              isOutOfStock ? 'opacity-70 grayscale-[25%]' : ''
            }`}
          />
        </Link>

        {/* Top-left badge */}
        {product.badge && (
          <span
            className={`pointer-events-none absolute left-3 top-3 inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
              BADGE_STYLES[product.badgeTone] || BADGE_STYLES.slate
            }`}
          >
            {product.badge}
          </span>
        )}

        {/* Top-right wishlist button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleWishlist(product)
          }}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-colors ${
            wished
              ? 'border-rose-200 bg-rose-50 text-rose-600'
              : 'border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:text-rose-600'
          }`}
        >
          <Heart className={`h-4 w-4 ${wished ? 'fill-current' : ''}`} />
        </button>

        {/* Quick View hover bar */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setQuickViewProduct(product)
          }}
          className="absolute inset-x-3 bottom-3 flex translate-y-2 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 py-2 text-xs font-semibold text-slate-800 opacity-0 shadow-sm transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-slate-50"
        >
          <Eye className="h-3.5 w-3.5" />
          Quick View
        </button>
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {product.brand}
          </span>
          <span className={`shrink-0 text-[11px] font-semibold ${availability.className}`}>
            {availability.label}
          </span>
        </div>

        <Link
          to={`/products/${product.id}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-slate-900 transition-colors hover:text-blue-700"
        >
          {product.name}
        </Link>

        <div className="mt-2">
          <RatingStars rating={product.rating} reviewCount={product.reviewCount} showValue size="sm" />
        </div>

        <p className="mt-1.5 text-[11px] text-slate-500">{product.delivery}</p>

        {/* Optional stock claimed bar for Special Offers */}
        {showProgress && typeof product.stockClaimed === 'number' && !isOutOfStock && (
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600">{product.stockClaimed}% claimed</span>
              <span className="font-semibold text-rose-600">Limited stock</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-rose-500 transition-all"
                style={{ width: `${product.stockClaimed}%` }}
              />
            </div>
          </div>
        )}

        {/* Pricing + CTA */}
        <div className="mt-auto pt-3.5">
          <div className="mb-3 flex flex-wrap items-baseline gap-2">
            <span className="tabular-nums text-lg font-extrabold text-slate-900">
              ${product.price.toFixed(2).replace(/\.00$/, '')}
            </span>
            {product.originalPrice && (
              <>
                <span className="tabular-nums text-xs text-slate-400 line-through">
                  ${product.originalPrice}
                </span>
                <span className="tabular-nums text-xs font-semibold text-emerald-700">
                  {discountPercent}% off
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={isOutOfStock}
            className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-colors ${
              isOutOfStock
                ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                : justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-blue-700'
            }`}
          >
            {isOutOfStock ? (
              'Out of Stock'
            ) : justAdded ? (
              <>
                <Check className="h-4 w-4" />
                Added to Cart
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5" />
                Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
