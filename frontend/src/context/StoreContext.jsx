import { useCallback, useEffect, useMemo, useState } from 'react'
import { addCartItem, fetchCart, removeCartItem, updateCartItemQty } from '../api/cart'
import { extractApiError } from '../api/errors'
import { createOrder } from '../api/orders'
import { fetchCategories } from '../api/products'
import { addWishlistItem, fetchWishlist, removeWishlistItem } from '../api/wishlist'
import { useAuth } from './auth'
import { StoreContext } from './store'

const FREE_SHIPPING_THRESHOLD = 49
const FLAT_SHIPPING_FEE = 9.99

export function StoreProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth()

  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)

  const [cartItems, setCartItems] = useState([])
  const [cartLoading, setCartLoading] = useState(false)
  const [cartError, setCartError] = useState('')

  const [wishlistItems, setWishlistItems] = useState([])
  const [wishlistLoading] = useState(false)

  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isWishlistOpen, setIsWishlistOpen] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((message, tone = 'default') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3200)
  }, [])

  // Load live categories once on mount (public API)
  useEffect(() => {
    let active = true
    fetchCategories()
      .then((data) => {
        if (active) setCategories(data)
      })
      .catch(() => {
        if (active) setCategories([])
      })
      .finally(() => {
        if (active) setCategoriesLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  // Synchronize persisted cart & wishlist whenever auth state changes
  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCartItems([])
      setCartError('')
      return
    }
    setCartLoading(true)
    setCartError('')
    try {
      const data = await fetchCart()
      setCartItems(data.items)
    } catch (error) {
      setCartError(extractApiError(error, 'Failed to load your cart.'))
    } finally {
      setCartLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (authLoading) return undefined
    let active = true

    if (!isAuthenticated) {
      Promise.resolve().then(() => {
        if (!active) return
        setCartItems([])
        setCartError('')
        setWishlistItems([])
      })
      return () => {
        active = false
      }
    }

    fetchCart()
      .then((data) => {
        if (active) {
          setCartItems(data.items)
          setCartError('')
        }
      })
      .catch((error) => {
        if (active) setCartError(extractApiError(error, 'Failed to load your cart.'))
      })

    fetchWishlist()
      .then((data) => {
        if (active) setWishlistItems(data)
      })
      .catch(() => {
        if (active) setWishlistItems([])
      })

    return () => {
      active = false
    }
  }, [authLoading, isAuthenticated])

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      if (!isAuthenticated) {
        showToast('Please sign in to add items to your cart.', 'default')
        return false
      }
      if (!product.inStock) {
        showToast(`${product.name} is currently out of stock.`)
        return false
      }
      try {
        const updatedCart = await addCartItem(product.apiId ?? product.id, quantity)
        setCartItems(updatedCart.items)
        showToast(`Added ${product.name} to cart`, 'success')
        return true
      } catch (error) {
        showToast(extractApiError(error, 'Could not add item to cart.'))
        return false
      }
    },
    [isAuthenticated, showToast],
  )

  const updateCartQuantity = useCallback(
    async (cartItemId, nextQty, maxStock) => {
      if (!isAuthenticated) return false

      if (nextQty <= 0) {
        try {
          await removeCartItem(cartItemId)
          setCartItems((prev) => prev.filter((item) => item.id !== cartItemId))
          showToast('Item removed from cart')
          return true
        } catch (error) {
          showToast(extractApiError(error, 'Could not remove item.'))
          return false
        }
      }

      if (typeof maxStock === 'number' && nextQty > maxStock) {
        showToast(`Only ${maxStock} unit(s) available in stock.`)
        return false
      }

      try {
        const updatedItem = await updateCartItemQty(cartItemId, nextQty)
        setCartItems((prev) =>
          prev.map((item) => (item.id === cartItemId ? updatedItem : item)),
        )
        return true
      } catch (error) {
        showToast(extractApiError(error, 'Could not update quantity.'))
        return false
      }
    },
    [isAuthenticated, showToast],
  )

  const removeFromCart = useCallback(
    async (cartItemId) => {
      if (!isAuthenticated) return false
      try {
        await removeCartItem(cartItemId)
        setCartItems((prev) => prev.filter((item) => item.id !== cartItemId))
        showToast('Item removed from cart')
        return true
      } catch (error) {
        showToast(extractApiError(error, 'Could not remove item from cart.'))
        return false
      }
    },
    [isAuthenticated, showToast],
  )

  const clearCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCartItems([])
      return
    }
    try {
      await Promise.all(cartItems.map((item) => removeCartItem(item.id)))
      setCartItems([])
      showToast('Cart cleared')
    } catch (error) {
      showToast(extractApiError(error, 'Could not clear cart.'))
    }
  }, [isAuthenticated, cartItems, showToast])

  const checkout = useCallback(
    async (payload = {}) => {
      if (!isAuthenticated) {
        showToast('Please sign in to place an order.')
        return null
      }
      const order = await createOrder(payload)
      setCartItems([])
      showToast(`Order ${order.order_number} placed successfully!`, 'success')
      return order
    },
    [isAuthenticated, showToast],
  )

  const toggleWishlist = useCallback(
    async (product) => {
      if (!isAuthenticated) {
        showToast('Please sign in to save items to your wishlist.')
        return false
      }
      const targetId = String(product.id)
      const existing = wishlistItems.find((entry) => String(entry.product.id) === targetId)

      if (existing) {
        try {
          await removeWishlistItem(existing.id)
          setWishlistItems((prev) => prev.filter((entry) => entry.id !== existing.id))
          showToast('Removed from wishlist')
          return true
        } catch (error) {
          showToast(extractApiError(error, 'Could not remove from wishlist.'))
          return false
        }
      }

      try {
        const created = await addWishlistItem(product.apiId ?? product.id)
        setWishlistItems((prev) => [created, ...prev])
        showToast(`Saved ${product.name} to wishlist`, 'rose')
        return true
      } catch (error) {
        showToast(extractApiError(error, 'Could not save to wishlist.'))
        return false
      }
    },
    [isAuthenticated, wishlistItems, showToast],
  )

  const isInWishlist = useCallback(
    (productId) => wishlistItems.some((entry) => String(entry.product.id) === String(productId)),
    [wishlistItems],
  )

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  )
  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cartItems],
  )
  const shippingFee = useMemo(() => {
    if (cartSubtotal === 0 || cartSubtotal >= FREE_SHIPPING_THRESHOLD) return 0
    return FLAT_SHIPPING_FEE
  }, [cartSubtotal])
  const cartTotal = useMemo(() => cartSubtotal + shippingFee, [cartSubtotal, shippingFee])

  const wishlist = useMemo(
    () => wishlistItems.map((entry) => String(entry.product.id)),
    [wishlistItems],
  )
  const wishlistProducts = useMemo(
    () => wishlistItems.map((entry) => entry.product),
    [wishlistItems],
  )

  const value = useMemo(
    () => ({
      categories,
      categoriesLoading,
      cart: cartItems,
      cartLoading,
      cartError,
      cartCount,
      cartSubtotal,
      shippingFee,
      cartTotal,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      wishlist,
      wishlistItems,
      wishlistProducts,
      wishlistLoading,
      isCartOpen,
      setIsCartOpen,
      isWishlistOpen,
      setIsWishlistOpen,
      quickViewProduct,
      setQuickViewProduct,
      searchQuery,
      setSearchQuery,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      checkout,
      refreshCart,
      toggleWishlist,
      isInWishlist,
      toasts,
      showToast,
    }),
    [
      categories,
      categoriesLoading,
      cartItems,
      cartLoading,
      cartError,
      cartCount,
      cartSubtotal,
      shippingFee,
      cartTotal,
      wishlist,
      wishlistItems,
      wishlistProducts,
      wishlistLoading,
      isCartOpen,
      isWishlistOpen,
      quickViewProduct,
      searchQuery,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      checkout,
      refreshCart,
      toggleWishlist,
      isInWishlist,
      toasts,
      showToast,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
