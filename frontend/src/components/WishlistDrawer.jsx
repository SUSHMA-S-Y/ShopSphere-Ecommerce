import { Link } from 'react-router-dom'
import { Heart, Loader2, ShoppingCart, Trash2, X } from 'lucide-react'
import { useAuth } from '../context/auth'
import { useStore } from '../context/store'

function WishlistDrawer() {
  const { isAuthenticated } = useAuth()
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    wishlistProducts,
    wishlistLoading,
    toggleWishlist,
    addToCart,
  } = useStore()

  if (!isWishlistOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        onClick={() => setIsWishlistOpen(false)}
      />

      <aside
        className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        aria-label="Wishlist"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-rose-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Wishlist{' '}
              <span className="tabular-nums text-sm font-medium text-slate-500">
                ({wishlistProducts.length})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsWishlistOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close wishlist"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!isAuthenticated ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Heart className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-slate-900">Sign in to view wishlist</h3>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Save favorite products directly to your ShopSphere account.
              </p>
              <Link
                to="/login"
                onClick={() => setIsWishlistOpen(false)}
                className="mt-5 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Sign In
              </Link>
            </div>
          ) : wishlistLoading ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
              Loading wishlist...
            </div>
          ) : wishlistProducts.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Heart className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-slate-900">No saved items yet</h3>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Tap the heart icon on any product to save favorites for later.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {wishlistProducts.map((product) => (
                <li key={product.id} className="flex gap-3.5 py-4 first:pt-0">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${product.id}`}
                        onClick={() => setIsWishlistOpen(false)}
                        className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {product.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        className="text-slate-400 hover:text-rose-600"
                        aria-label={`Remove ${product.name} from wishlist`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1 tabular-nums text-sm font-bold text-slate-900">
                      ${product.price.toFixed(2).replace(/\.00$/, '')}
                    </p>
                    <button
                      type="button"
                      disabled={!product.inStock}
                      onClick={async () => {
                        const added = await addToCart(product, 1)
                        if (added) await toggleWishlist(product)
                      }}
                      className="mt-2 inline-flex h-8 w-fit items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {product.inStock ? 'Move to Cart' : 'Out of Stock'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  )
}

export default WishlistDrawer
