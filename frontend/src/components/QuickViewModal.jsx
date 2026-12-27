import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Heart, ShieldCheck, ShoppingCart, Star, Truck, X } from 'lucide-react'
import { useStore } from '../context/store'

function QuickViewContent({ product, onClose }) {
  const { addToCart, toggleWishlist, isInWishlist } = useStore()
  const [selectedVariant, setSelectedVariant] = useState(product.variants?.[0] || 'Standard')
  const [quantity, setQuantity] = useState(1)

  const wished = isInWishlist(product.id)
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      className="animate-fade-in relative z-10 grid w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl md:grid-cols-2"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50"
        aria-label="Close quick view"
      >
        <X className="h-4 w-4" />
      </button>

      {/* Image */}
      <div className="relative flex aspect-square items-center justify-center bg-slate-100 md:aspect-auto">
        <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
        {discount > 0 && (
          <span className="absolute left-4 top-4 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
            Save {discount}%
          </span>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-col p-6 sm:p-7">
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
          {product.brand} · {product.categoryLabel}
        </span>
        <h2 className="font-display mt-1.5 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
          {product.name}
        </h2>

        <div className="mt-2.5 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
          <span className="text-xs text-slate-500">
            {product.reviewCount.toLocaleString()} verified reviews
          </span>
        </div>

        <div className="mt-4 flex items-baseline gap-2.5 border-y border-slate-100 py-3.5">
          <span className="tabular-nums text-2xl font-extrabold text-slate-900">
            ${product.price}
          </span>
          {product.originalPrice && (
            <span className="tabular-nums text-sm text-slate-400 line-through">
              ${product.originalPrice}
            </span>
          )}
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" />
            In Stock
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>

        {/* Variant Selector */}
        {product.variants?.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Option: <span className="font-normal text-slate-500">{selectedVariant}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => (
                <button
                  key={variant}
                  type="button"
                  onClick={() => setSelectedVariant(variant)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedVariant === variant
                      ? 'border-blue-700 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {variant}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex items-center gap-2.5">
          <div className="inline-flex h-11 items-center rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-3 text-slate-600 hover:text-slate-900"
              aria-label="Decrease quantity"
            >
              -
            </button>
            <span className="tabular-nums w-7 text-center text-sm font-semibold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="px-3 text-slate-600 hover:text-slate-900"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              addToCart(product, quantity, selectedVariant)
              onClose()
            }}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
          >
            <ShoppingCart className="h-4 w-4" />
            Add to Cart
          </button>

          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label="Toggle wishlist"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              wished
                ? 'border-rose-200 bg-rose-50 text-rose-600'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Heart className={`h-5 w-5 ${wished ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-slate-400" />
            {product.delivery}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
            1-year warranty
          </span>
          <Link
            to={`/products/${product.id}`}
            onClick={onClose}
            className="ml-auto font-semibold text-blue-700 hover:underline"
          >
            View full details →
          </Link>
        </div>
      </div>
    </div>
  )
}

function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct } = useStore()

  if (!quickViewProduct) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={() => setQuickViewProduct(null)}
      />
      <QuickViewContent
        key={quickViewProduct.id}
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  )
}

export default QuickViewModal
