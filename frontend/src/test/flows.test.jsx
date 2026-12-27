import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../context/auth'
import { StoreContext } from '../context/store'
import Login from '../pages/Login'
import Register from '../pages/Register'
import ProtectedRoute from '../components/ProtectedRoute'
import CartDrawer from '../components/CartDrawer'

const baseStore = {
  categories: [],
  cartCount: 0,
  wishlist: [],
  setIsCartOpen: vi.fn(),
  setIsWishlistOpen: vi.fn(),
  searchQuery: '',
  setSearchQuery: vi.fn(),
  setQuickViewProduct: vi.fn(),
  showToast: vi.fn(),
}

function renderWithProviders(ui, { auth = {}, store = {}, initialEntries = ['/'] } = {}) {
  const authValue = {
    user: null,
    isAuthenticated: false,
    isAdmin: false,
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...auth,
  }
  return render(
    <AuthContext.Provider value={authValue}>
      <StoreContext.Provider value={{ ...baseStore, ...store }}>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </StoreContext.Provider>
    </AuthContext.Provider>,
  )
}

describe('Auth, Cart, and ProtectedRoute Flows', () => {
  it('Login shows validation errors when submitted empty', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Login />)
    await user.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByText('Enter your email address or username.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
  })

  it('Login surfaces backend error message on failed sign-in', async () => {
    const user = userEvent.setup()
    const login = vi.fn().mockRejectedValue({
      response: { data: { detail: 'Invalid email/username or password.' } },
    })
    renderWithProviders(<Login />, { auth: { login } })
    await user.type(screen.getByLabelText('Email or Username'), 'alice')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Sign In' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email/username or password.')
    })
  })

  it('Register validates mismatched passwords before calling API', async () => {
    const user = userEvent.setup()
    const register = vi.fn()
    renderWithProviders(<Register />, { auth: { register } })
    await user.type(screen.getByLabelText('Username *'), 'newuser')
    await user.type(screen.getByLabelText('Email Address *'), 'new@test.com')
    await user.type(screen.getByLabelText('Password *'), 'StrongPass!1')
    await user.type(screen.getByLabelText('Confirm Password *'), 'DifferentPass!2')
    await user.click(screen.getByRole('button', { name: 'Create Account' }))
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })

  it('ProtectedRoute blocks non-admin customers from admin routes', () => {
    renderWithProviders(
      <Routes>
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <div>Secret Admin Panel</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      {
        auth: { user: { username: 'alice', role: 'customer' }, isAuthenticated: true, isAdmin: false },
        initialEntries: ['/admin'],
      },
    )
    expect(screen.getByText('Access Restricted')).toBeInTheDocument()
    expect(screen.queryByText('Secret Admin Panel')).not.toBeInTheDocument()
  })

  it('CartDrawer calculates subtotal, shipping, and total and invokes quantity/remove actions', async () => {
    const user = userEvent.setup()
    const updateCartQuantity = vi.fn()
    const removeFromCart = vi.fn()
    renderWithProviders(<CartDrawer />, {
      auth: { isAuthenticated: true, user: { username: 'alice' } },
      store: {
        isCartOpen: true,
        cart: [
          {
            id: 10,
            quantity: 1,
            product: {
              id: '1',
              name: 'Mini Cable',
              brand: 'Auralis',
              price: 30,
              stockCount: 5,
              image: '/images/prod-headphones.jpg',
            },
          },
        ],
        cartLoading: false,
        cartError: '',
        cartCount: 1,
        cartSubtotal: 30,
        shippingFee: 9.99,
        cartTotal: 39.99,
        freeShippingThreshold: 49,
        updateCartQuantity,
        removeFromCart,
        clearCart: vi.fn(),
        refreshCart: vi.fn(),
      },
    })

    expect(screen.getByText('$30.00')).toBeInTheDocument()
    expect(screen.getByText('$9.99')).toBeInTheDocument()
    expect(screen.getByText('$39.99')).toBeInTheDocument()

    await user.click(screen.getByLabelText('Increase quantity'))
    expect(updateCartQuantity).toHaveBeenCalledWith(10, 2, 5)

    await user.click(screen.getByLabelText('Remove Mini Cable'))
    expect(removeFromCart).toHaveBeenCalledWith(10)
  })
})
