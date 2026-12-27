import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import RatingStars from '../components/RatingStars'
import SearchBar from '../components/SearchBar'
import Pagination from '../components/Pagination'
import ProductCard from '../components/ProductCard'
import { StoreContext } from '../context/store'

const mockStoreValue = {
  addToCart: vi.fn(),
  toggleWishlist: vi.fn(),
  isInWishlist: vi.fn(() => false),
  setQuickViewProduct: vi.fn(),
}

describe('Core Catalog Components', () => {
  it('renders RatingStars with value and review count', () => {
    render(<RatingStars rating={4.5} reviewCount={128} showValue />)
    expect(screen.getByLabelText('Rated 4.5 out of 5 stars')).toBeInTheDocument()
    expect(screen.getByText('4.5')).toBeInTheDocument()
    expect(screen.getByText('(128)')).toBeInTheDocument()
  })

  it('SearchBar emits changes and clears input', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SearchBar value="phone" onChange={onChange} />)
    await user.click(screen.getByLabelText('Clear search'))
    expect(onChange).toHaveBeenCalledWith('')
  })

  it('Pagination renders pages and triggers onPageChange', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    window.scrollTo = vi.fn()
    render(
      <Pagination currentPage={1} totalItems={16} itemsPerPage={8} onPageChange={onPageChange} />,
    )
    expect(screen.getByText(/Showing/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '2' }))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('ProductCard disables Add to Cart when out of stock', () => {
    const outOfStockProduct = {
      id: '14',
      name: 'PureAir Purifier',
      brand: 'PureAir',
      category: 'home-appliances',
      categoryLabel: 'Home Appliances',
      price: 189,
      originalPrice: 249,
      rating: 4.8,
      reviewCount: 50,
      image: '/images/prod-espresso.jpg',
      inStock: false,
      stockCount: 0,
      delivery: 'Restocking soon',
    }
    render(
      <StoreContext.Provider value={mockStoreValue}>
        <MemoryRouter>
          <ProductCard product={outOfStockProduct} />
        </MemoryRouter>
      </StoreContext.Provider>,
    )
    expect(screen.getByRole('button', { name: 'Out of Stock' })).toBeDisabled()
  })

  it('ProductCard invokes addToCart for in-stock items', async () => {
    const user = userEvent.setup()
    const addToCart = vi.fn()
    const product = {
      id: '1',
      name: 'Headphones',
      brand: 'Auralis',
      category: 'electronics',
      categoryLabel: 'Electronics',
      price: 249,
      originalPrice: 349,
      rating: 4.9,
      reviewCount: 100,
      image: '/images/prod-headphones.jpg',
      inStock: true,
      stockCount: 10,
      delivery: 'Free Express Delivery',
    }
    render(
      <StoreContext.Provider value={{ ...mockStoreValue, addToCart }}>
        <MemoryRouter>
          <ProductCard product={product} />
        </MemoryRouter>
      </StoreContext.Provider>,
    )
    await user.click(screen.getByRole('button', { name: /Add to Cart/i }))
    expect(addToCart).toHaveBeenCalledWith(product, 1)
  })
})
