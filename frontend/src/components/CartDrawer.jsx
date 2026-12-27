import { Link } from 'react-router-dom'
import { AlertCircle, Loader2, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react'
import { useAuth } from '../context/auth'
import { useStore } from '../context/store'

function CartDrawer() {
  const { isAuthenticated } = useAuth()
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    cartLoading,
    cartError,
    cartCount,
    cartSubtotal,
    shippingFee,
    cartTotal,
    freeShippingThreshold,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    refreshCart,
  } = useStore()

  if (!isCartOpen) return null

  const remaining = Math.max(0, freeShippingThreshold - cartSubtotal)

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        onClick={() => setIsCartOpen(false)}
      />

      <aside
        className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        aria-label="Shopping cart"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-blue-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Your Cart{' '}
              <span className="tabular-nums text-sm font-medium text-slate-500">({cartCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {isAuthenticated && cart.length > 0 && (
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
            {remaining === 0 ? (
              <p className="text-xs font-semibold text-emerald-700">
                You’ve unlocked Free Express Delivery on this order.
              </p>
            ) : (
              <p className="text-xs text-slate-600">
                Add <strong className="tabular-nums text-slate-900">${remaining.toFixed(2)}</strong>{' '}
                more for free express delivery.
              </p>
            )}
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{
                  width: `${Math.min(100, (cartSubtotal / freeShippingThreshold) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!isAuthenticated ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-slate-900">Sign in to view your cart</h3>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Your shopping cart is securely synced to your ShopSphere account.
              </p>
              <Link
                to="/login"
                onClick={() => setIsCartOpen(false)}
                className="mt-5 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Sign In
              </Link>
            </div>
          ) : cartLoading ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
              Loading your cart...
            </div>
          ) : cartError ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <AlertCircle className="h-8 w-8 text-rose-500" />
              <p className="mt-2 text-sm text-rose-700">{cartError}</p>
              <button
                type="button"
                onClick={refreshCart}
                className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Retry
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-slate-900">Your cart is empty</h3>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Explore trending electronics, fashion, and home essentials to add items here.
              </p>
              <Link
                to="/products"
                onClick={() => setIsCartOpen(false)}
                className="mt-5 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Browse Products
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {cart.map((item) => {
                const { id, product, quantity } = item
                return (
                  <li key={id} className="flex gap-3.5 py-4 first:pt-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover"
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/products/${product.id}`}
                          onClick={() => setIsCartOpen(false)}
                          className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(id)}
                          className="text-slate-400 transition-colors hover:text-rose-600"
                          aria-label={`Remove ${product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {product.brand} · {product.stockCount} in stock
                      </p>

                      <div className="mt-auto flex items-center justify-between pt-2.5">
                        <div className="inline-flex items-center rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(id, quantity - 1, product.stockCount)}
                            className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-50"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="tabular-nums w-8 text-center text-xs font-semibold text-slate-900">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(id, quantity + 1, product.stockCount)}
                            disabled={quantity >= product.stockCount}
                            className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="tabular-nums text-sm font-bold text-slate-900">
                          ${(product.price * quantity).toFixed(2).replace(/\.00$/, '')}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Footer summary */}
        {isAuthenticated && cart.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold text-slate-900">
                  ${cartSubtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="tabular-nums font-medium text-emerald-700">
                  {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900">
                <span>Total Amount</span>
                <span className="tabular-nums">${cartTotal.toFixed(2)}</span>
              </div>
            </div>

            <Link
              to="/checkout"
              onClick={() => setIsCartOpen(false)}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
            >
              Proceed to Checkout
            </Link>

            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Synced with SQLite via Django API
              </span>
              <button
                type="button"
                onClick={clearCart}
                className="font-medium text-slate-500 hover:text-rose-600"
              >
                Clear cart
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}

export default CartDrawer
