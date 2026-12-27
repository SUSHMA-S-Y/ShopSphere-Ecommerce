import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react'
import { extractApiError } from '../api/errors'
import { fetchProductById, fetchProductReviews, fetchProducts } from '../api/products'
import { useStore } from '../context/store'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import RatingStars from '../components/RatingStars'
import ProductGrid from '../components/ProductGrid'

function ProductDetailsView({ product, relatedProducts, reviews }) {
  const { addToCart, toggleWishlist, isInWishlist } = useStore()

  const gallery =
    product.images && product.images.length > 0 ? product.images : [product.image]

  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)
  const [adding, setAdding] = useState(false)

  const isOutOfStock = !product.inStock || product.stockCount === 0
  const maxQuantity = product.stockCount > 0 ? product.stockCount : 1
  const wished = isInWishlist(product.id)

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0
  const savingsAmount = product.originalPrice ? product.originalPrice - product.price : 0

  async function handleAddToCart() {
    if (isOutOfStock || adding) return
    setAdding(true)
    const ok = await addToCart(product, quantity)
    setAdding(false)
    if (ok) {
      setJustAdded(true)
      setTimeout(() => setJustAdded(false), 1500)
    }
  }

  function prevImage() {
    setActiveImageIndex((prev) => (prev - 1 + gallery.length) % gallery.length)
  }

  function nextImage() {
    setActiveImageIndex((prev) => (prev + 1) % gallery.length)
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <Link to="/" className="hover:text-blue-700">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to={`/category/${product.category}`} className="hover:text-blue-700">
          {product.categoryLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-medium text-slate-900">{product.name}</span>
      </nav>

      <section className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 lg:grid-cols-12">
        {/* Multi-Image Gallery */}
        <div className="lg:col-span-6">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <img
              src={gallery[activeImageIndex]}
              alt={`${product.name} view ${activeImageIndex + 1}`}
              className="h-full w-full object-cover"
            />

            {discountPercent > 0 && (
              <span className="absolute left-4 top-4 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                Save {discountPercent}%
              </span>
            )}

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  aria-label="Previous product image"
                  className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  aria-label="Next product image"
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {gallery.map((imgSrc, index) => (
                <button
                  key={`${imgSrc}-${index}`}
                  type="button"
                  onClick={() => setActiveImageIndex(index)}
                  aria-label={`Select image ${index + 1}`}
                  className={`aspect-square overflow-hidden rounded-xl border-2 bg-slate-100 transition-colors ${
                    index === activeImageIndex
                      ? 'border-blue-700 ring-2 ring-blue-100'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={imgSrc}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to={`/category/${product.category}`}
              className="text-xs font-semibold uppercase tracking-wider text-blue-700 hover:underline"
            >
              {product.brand} · {product.categoryLabel}
            </Link>
            <span className="text-[11px] font-medium text-slate-400">SKU: {product.sku}</span>
          </div>

          <h1 className="font-display mt-2 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <RatingStars
              rating={product.rating}
              reviewCount={product.reviewCount}
              showValue
              size="md"
            />
            <span className="text-xs text-slate-400">|</span>
            {isOutOfStock ? (
              <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                Out of Stock
              </span>
            ) : product.stockCount <= 5 ? (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Low Stock — Only {product.stockCount} left
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                In Stock ({product.stockCount} available)
              </span>
            )}
          </div>

          <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="tabular-nums text-3xl font-extrabold text-slate-900">
                ${product.price.toFixed(2).replace(/\.00$/, '')}
              </span>
              {product.originalPrice && (
                <span className="tabular-nums text-base text-slate-400 line-through">
                  ${product.originalPrice.toFixed(2).replace(/\.00$/, '')}
                </span>
              )}
              {discountPercent > 0 && (
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  {discountPercent}% off · Save ${savingsAmount.toFixed(2).replace(/\.00$/, '')}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Inclusive of applicable taxes. {product.delivery}.
            </p>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-600">{product.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-12 items-center rounded-xl border border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={isOutOfStock || quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-full w-10 items-center justify-center text-slate-600 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                aria-label="Quantity"
                className="tabular-nums w-10 text-center text-sm font-bold text-slate-900"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                disabled={isOutOfStock || quantity >= maxQuantity}
                aria-label="Increase quantity"
                className="flex h-full w-10 items-center justify-center text-slate-600 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock || adding}
              className={`inline-flex h-12 flex-1 min-w-[180px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition-colors ${
                isOutOfStock
                  ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                  : justAdded
                    ? 'bg-emerald-600 text-white'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isOutOfStock ? (
                'Currently Out of Stock'
              ) : justAdded ? (
                <>
                  <Check className="h-4 w-4" />
                  Added to Cart
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  Add to Cart
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                wished
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:text-rose-600'
              }`}
            >
              <Heart className={`h-5 w-5 ${wished ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{wished ? 'Saved' : 'Wishlist'}</span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <Truck className="h-4 w-4 shrink-0 text-blue-700" />
              <span>{product.delivery}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <RotateCcw className="h-4 w-4 shrink-0 text-blue-700" />
              <span>30-day easy returns</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 shrink-0 text-blue-700" />
              <span>Verified authentic warranty</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-slate-900">Product Overview</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{product.description}</p>
          <dl className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Brand</dt>
              <dd className="font-medium text-slate-900">{product.brand}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Department</dt>
              <dd className="font-medium text-slate-900">{product.categoryLabel}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">SKU</dt>
              <dd className="font-medium text-slate-900">{product.sku}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-slate-900">Specifications</h2>
          {product.specifications && Object.keys(product.specifications).length > 0 ? (
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-slate-200">
                  {Object.entries(product.specifications).map(([label, value], index) => (
                    <tr key={label} className={index % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                      <th className="w-2/5 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {label}
                      </th>
                      <td className="px-4 py-3 font-medium text-slate-900">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Detailed specifications coming soon.</p>
          )}
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Customer Reviews ({reviews.length})
          </h2>
          <div className="mt-4 divide-y divide-slate-100">
            {reviews.map((review) => (
              <article key={review.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <RatingStars rating={review.rating} size="sm" />
                  <span className="text-sm font-semibold text-slate-900">{review.user_name}</span>
                  {review.is_verified_purchase && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Verified Purchase
                    </span>
                  )}
                </div>
                {review.title && (
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{review.title}</h3>
                )}
                {review.comment && <p className="mt-1 text-sm text-slate-600">{review.comment}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                You May Also Like
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Related Products
              </h2>
            </div>
            <Link
              to="/products"
              className="text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              View All
            </Link>
          </div>
          <ProductGrid products={relatedProducts} columns={4} />
        </section>
      )}
    </main>
  )
}

function ProductDetails() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [relatedProducts, setRelatedProducts] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [prevId, setPrevId] = useState(id)
  if (id !== prevId) {
    setPrevId(id)
    setLoading(true)
    setError('')
  }

  useEffect(() => {
    let active = true

    fetchProductById(id)
      .then(async (loaded) => {
        if (!active) return
        setProduct(loaded)
        setError('')
        const [relRes, revRes] = await Promise.all([
          fetchProducts({ page_size: 5, category: loaded.category }),
          fetchProductReviews(loaded.apiId ?? loaded.id),
        ])
        if (!active) return
        setRelatedProducts(relRes.results.filter((p) => p.id !== loaded.id).slice(0, 4))
        setReviews(revRes.results)
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Product not found.'))
          setProduct(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      {loading ? (
        <main className="mx-auto flex max-w-xl items-center justify-center gap-2.5 px-6 py-28 text-sm font-medium text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
          <span>Loading product details...</span>
        </main>
      ) : error || !product ? (
        <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
          <AlertCircle className="h-10 w-10 text-rose-500" />
          <h1 className="font-display mt-3 text-3xl font-bold text-slate-900">Product not found</h1>
          <p className="mt-2 text-sm text-slate-600">{error || 'We could not find this product.'}</p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Products
          </Link>
        </main>
      ) : (
        <ProductDetailsView
          key={product.id}
          product={product}
          relatedProducts={relatedProducts}
          reviews={reviews}
        />
      )}
      <Footer />
    </div>
  )
}

export default ProductDetails
