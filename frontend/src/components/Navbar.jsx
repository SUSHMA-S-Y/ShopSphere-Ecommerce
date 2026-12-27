import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  ChevronDown,
  Dumbbell,
  Heart,
  Home,
  Laptop,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  Shirt,
  ShoppingCart,
  Smartphone,
  Sparkles,
  User,
  Watch,
  X,
} from 'lucide-react'
import { fetchProducts } from '../api/products'
import { useAuth } from '../context/auth'
import { useStore } from '../context/store'
import Logo from './Logo'

const ICON_MAP = {
  Laptop,
  Shirt,
  Smartphone,
  Home,
  Sparkles,
  Dumbbell,
  BookOpen,
  Watch,
}

function Navbar() {
  const navigate = useNavigate()
  const { user, isAdmin, logout } = useAuth()
  const {
    categories,
    cartCount,
    wishlist,
    setIsCartOpen,
    setIsWishlistOpen,
    searchQuery,
    setSearchQuery,
    setQuickViewProduct,
    showToast,
  } = useStore()

  const [searchSuggestions, setSearchSuggestions] = useState([])

  const displayName = user ? user.full_name || user.username : ''
  const firstName = user ? user.first_name || user.username : ''

  const [selectedCategory, setSelectedCategory] = useState('all')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const searchContainerRef = useRef(null)
  const categoriesRef = useRef(null)
  const profileRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsSearchFocused(false)
      }
      if (categoriesRef.current && !categoriesRef.current.contains(event.target)) {
        setIsCategoriesOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const q = searchQuery.trim()
    if (!q) return undefined
    let active = true
    const timer = setTimeout(() => {
      const params = { search: q, page_size: 5 }
      if (selectedCategory !== 'all') params.category = selectedCategory
      fetchProducts(params)
        .then((res) => {
          if (active) setSearchSuggestions(res.results)
        })
        .catch(() => {
          if (active) setSearchSuggestions([])
        })
    }, 200)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [searchQuery, selectedCategory])

  const visibleSuggestions = searchQuery.trim() ? searchSuggestions : []

  function handleSearchSubmit(event) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (selectedCategory !== 'all') params.set('category', selectedCategory)
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    setIsSearchFocused(false)
    setIsMobileMenuOpen(false)
    navigate(`/products${params.toString() ? `?${params.toString()}` : ''}`)
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white">
      {/* Top utility announcement strip */}
      <div className="bg-slate-900 text-slate-200">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 text-xs sm:px-6 lg:px-8">
          <p className="truncate">
            Free Express Delivery on orders over <span className="font-semibold text-white">$49</span>
            <span className="mx-2 hidden text-slate-500 sm:inline">|</span>
            <span className="hidden sm:inline">30-Day Easy Returns</span>
          </p>
          <div className="hidden items-center gap-4 md:flex">
            <span className="inline-flex items-center gap-1 text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-blue-400" />
              Deliver to: <strong className="font-medium text-white">New York 10001</strong>
            </span>
            <Link to="/products" className="text-slate-300 transition-colors hover:text-white">
              Today’s Deals
            </Link>
            <a href="#footer" className="text-slate-300 transition-colors hover:text-white">
              Help Center
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-5 sm:px-6 lg:h-[72px] lg:px-8">
        {/* Left: Mobile toggle + Logo + Categories button */}
        <div className="flex items-center gap-2.5 sm:gap-5">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 lg:hidden"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Logo />

          {/* Desktop Categories Mega-Menu */}
          <div className="relative hidden lg:block" ref={categoriesRef}>
            <button
              type="button"
              onClick={() => setIsCategoriesOpen((v) => !v)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${
                isCategoriesOpen
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
              aria-expanded={isCategoriesOpen}
            >
              Categories
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  isCategoriesOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isCategoriesOpen && (
              <div className="animate-fade-in absolute left-0 top-12 z-50 w-[640px] rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Shop by Department
                  </span>
                  <Link
                    to="/products"
                    onClick={() => setIsCategoriesOpen(false)}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Browse All Products
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((category) => {
                    const Icon = ICON_MAP[category.icon] || Laptop
                    return (
                      <Link
                        key={category.id}
                        to={`/category/${category.slug}`}
                        onClick={() => setIsCategoriesOpen(false)}
                        className="group flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-slate-50"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition-colors group-hover:bg-blue-50 group-hover:text-blue-700">
                          <Icon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                            {category.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">{category.tagline}</p>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Desktop Search Bar */}
        <div className="relative hidden flex-1 max-w-2xl md:block" ref={searchContainerRef}>
          <form
            onSubmit={handleSearchSubmit}
            className={`flex h-11 items-center overflow-hidden rounded-xl border bg-slate-50 transition-colors ${
              isSearchFocused
                ? 'border-blue-600 bg-white ring-2 ring-blue-100'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter search by category"
              className="hidden h-full shrink-0 border-r border-slate-200 bg-transparent px-3 py-0 text-xs font-medium leading-[2.75rem] text-slate-600 focus:outline-none lg:block"
            >
              <option value="all">All</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for headphones, mobiles, jackets, books..."
              className="h-full flex-1 bg-transparent px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mr-1 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <button
              type="submit"
              className="flex h-full items-center gap-1.5 bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
              <span className="hidden lg:inline">Search</span>
            </button>
          </form>

          {/* Instant search suggestions dropdown */}
          {isSearchFocused && searchQuery.trim().length > 0 && (
            <div className="animate-fade-in absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              {visibleSuggestions.length > 0 ? (
                <div>
                  <div className="border-b border-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Matching Products
                  </div>
                  <ul>
                    {visibleSuggestions.map((product) => (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setQuickViewProduct(product)
                            setIsSearchFocused(false)
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-50"
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-11 w-11 rounded-lg border border-slate-100 bg-slate-100 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500">{product.categoryLabel}</p>
                          </div>
                          <span className="tabular-nums text-sm font-bold text-slate-900">
                            ${product.price}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-center text-xs font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    See all results for “{searchQuery.trim()}”
                  </button>
                </div>
              ) : (
                <div className="px-4 py-6 text-center text-sm text-slate-500">
                  No products found matching “{searchQuery.trim()}”.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Login / Register link when signed out */}
          {!user ? (
            <Link
              to="/login"
              className="hidden h-10 items-center rounded-lg border border-slate-200 px-3.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-50 sm:inline-flex"
            >
              Login / Register
            </Link>
          ) : (
            <Link
              to="/profile"
              className="hidden text-xs font-medium text-slate-600 hover:text-blue-700 xl:inline"
            >
              Hi, <strong className="font-semibold text-slate-900">{firstName}</strong>
            </Link>
          )}

          {/* Wishlist */}
          <button
            type="button"
            onClick={() => setIsWishlistOpen(true)}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Open wishlist"
          >
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="tabular-nums absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Shopping Cart */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Open shopping cart"
          >
            <span className="relative">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="tabular-nums absolute -right-2 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-700 px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </span>
            <span className="hidden text-sm font-semibold lg:inline">Cart</span>
          </button>

          {/* User Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setIsProfileOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-transparent text-slate-700 transition-colors hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              aria-label="User profile menu"
              aria-expanded={isProfileOpen}
            >
              {user ? (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              ) : (
                <User className="h-5 w-5" />
              )}
            </button>

            {isProfileOpen && (
              <div className="animate-fade-in absolute right-0 top-12 z-50 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                {user ? (
                  <div className="mb-1 border-b border-slate-100 px-3 py-2.5">
                    <p className="text-sm font-semibold text-slate-900">{displayName}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                    <span className="mt-1.5 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                      {isAdmin ? 'Administrator' : 'Customer'}
                    </span>
                  </div>
                ) : (
                  <div className="mb-1 border-b border-slate-100 p-2">
                    <Link
                      to="/login"
                      onClick={() => setIsProfileOpen(false)}
                      className="block w-full rounded-lg bg-blue-700 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      Sign In
                    </Link>
                    <p className="mt-2 text-center text-[11px] text-slate-500">
                      New here?{' '}
                      <Link
                        to="/register"
                        onClick={() => setIsProfileOpen(false)}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        Create account
                      </Link>
                    </p>
                  </div>
                )}

                {user && isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Admin Dashboard
                  </Link>
                )}

                {user && (
                  <Link
                    to="/profile"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <User className="h-4 w-4 text-slate-500" />
                    My Profile
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false)
                    setIsWishlistOpen(true)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <Heart className="h-4 w-4 text-slate-500" />
                  Saved Wishlist ({wishlist.length})
                </button>
                <Link
                  to="/orders"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <Package className="h-4 w-4 text-slate-500" />
                  My Orders
                </Link>
                {user && (
                  <button
                    type="button"
                    onClick={async () => {
                      setIsProfileOpen(false)
                      await logout()
                      showToast('Signed out of ShopSphere')
                      navigate('/login')
                    }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-slate-100 px-3 py-2 pt-2.5 text-sm text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="border-t border-slate-100 px-4 py-2.5 md:hidden">
        <form
          onSubmit={handleSearchSubmit}
          className="flex h-10 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-blue-600 focus-within:bg-white"
        >
          <Search className="ml-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ShopSphere..."
            className="h-full flex-1 bg-transparent px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mr-2 text-slate-400"
              aria-label="Clear mobile search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              All Categories
            </span>
            {!user && (
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-xs font-semibold text-blue-700"
              >
                Login / Register
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((category) => {
              const Icon = ICON_MAP[category.icon] || Laptop
              return (
                <Link
                  key={category.id}
                  to={`/category/${category.slug}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Icon className="h-4 w-4 text-slate-600" />
                  <span className="truncate">{category.name}</span>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
