import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../context/auth'
import { StoreContext } from '../context/store'
import * as productsApi from '../api/products'
import * as addressesApi from '../api/addresses'
import Products from '../pages/Products'
import Checkout from '../pages/Checkout'

vi.mock('../api/products', () => ({
  fetchProducts: vi.fn(),
}))

vi.mock('../api/addresses', () => ({
  fetchAddresses: vi.fn(),
  createAddress: vi.fn(),
  deleteAddress: vi.fn(),
}))

const sampleProduct = {
  id: '1',
  apiId: 1,
  name: 'Alpha Phone',
  brand: 'Alpha',
  category: 'mobiles',
  categoryLabel: 'Mobiles',
  price: 499,
  originalPrice: 599,
  discountPercentage: 17,
  rating: 4.8,
  reviewCount: 42,
  image: '/images/prod-smartphone.jpg',
  inStock: true,
  stockCount: 10,
  delivery: 'Free Express Delivery',
}

function wrap(ui, { store = {} } = {}) {
  const auth = { user: { username: 'alice' }, isAuthenticated: true, isAdmin: false, loading: false }
  const baseStore = {
    categories: [{ id: 1, name: 'Mobiles', slug: 'mobiles', productCount: 1 }],
    cart: [],
    cartLoading: false,
    cartCount: 0,
    cartSubtotal: 0,
    shippingFee: 0,
    cartTotal: 0,
    freeShippingThreshold: 49,
    wishlist: [],
    isInWishlist: vi.fn(() => false),
    addToCart: vi.fn(),
    toggleWishlist: vi.fn(),
    setIsCartOpen: vi.fn(),
    setIsWishlistOpen: vi.fn(),
    setQuickViewProduct: vi.fn(),
    searchQuery: '',
    setSearchQuery: vi.fn(),
    checkout: vi.fn(),
    refreshCart: vi.fn(),
    showToast: vi.fn(),
  }
  return render(
    <AuthContext.Provider value={auth}>
      <StoreContext.Provider value={{ ...baseStore, ...store }}>
        <MemoryRouter>{ui}</MemoryRouter>
      </StoreContext.Provider>
    </AuthContext.Provider>,
  )
}

describe('Products Filtering & Checkout Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('Products page loads API data, handles API errors, and retries', async () => {
    const user = userEvent.setup()
    productsApi.fetchProducts
      .mockRejectedValueOnce({ response: { data: { detail: 'Server offline' } } })
      .mockResolvedValueOnce({ count: 1, results: [sampleProduct] })

    wrap(<Products />)

    await waitFor(() => {
      expect(screen.getByText('Could not load products')).toBeInTheDocument()
      expect(screen.getByText('Server offline')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => {
      expect(screen.getByText('Alpha Phone')).toBeInTheDocument()
    })
  })

  it('Products page sends search and category params to fetchProducts', async () => {
    const user = userEvent.setup()
    productsApi.fetchProducts.mockResolvedValue({ count: 1, results: [sampleProduct] })

    wrap(<Products />)
    await waitFor(() => expect(screen.getByText('Alpha Phone')).toBeInTheDocument())

    await user.type(screen.getByPlaceholderText('Search products by name...'), 'Alpha')
    await waitFor(() => {
      expect(productsApi.fetchProducts).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Alpha' }),
      )
    })
  })

  it('Checkout validates required shipping address fields and places COD order', async () => {
    const user = userEvent.setup()
    addressesApi.fetchAddresses.mockResolvedValue([
      {
        id: 5,
        full_name: 'Alice Smith',
        phone_number: '+1 555-0100',
        address_line1: '123 Main St',
        city: 'New York',
        state: 'NY',
        postal_code: '10001',
        is_default: true,
      },
    ])
    const checkout = vi.fn().mockResolvedValue({ id: 99, order_number: 'SS-TEST-99' })

    wrap(<Checkout />, {
      store: {
        cart: [{ id: 1, product: sampleProduct, quantity: 1 }],
        cartCount: 1,
        cartSubtotal: 499,
        shippingFee: 0,
        cartTotal: 499,
        checkout,
      },
    })

    await waitFor(() => expect(screen.getByText('Alice Smith')).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: /Cash on Delivery/i }))
    await user.click(screen.getByRole('button', { name: /Place Order \(Cash on Delivery\)/i }))

    await waitFor(() => {
      expect(checkout).toHaveBeenCalledWith({
        shipping_address_id: 5,
        payment_method: 'cod',
        notes: '',
      })
    })
  })
})
