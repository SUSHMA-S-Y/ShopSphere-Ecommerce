import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { extractApiError } from '../api/errors'
import { fetchProducts } from '../api/products'
import Navbar from '../components/Navbar'
import HeroSection from '../components/HeroSection'
import CategorySection from '../components/CategorySection'
import ProductSection from '../components/ProductSection'
import SpecialOffersSection from '../components/SpecialOffersSection'
import NewsletterSection from '../components/NewsletterSection'
import Footer from '../components/Footer'

const TRENDING_TABS = [
  { label: 'All', value: 'all' },
  { label: 'Electronics', value: 'electronics' },
  { label: 'Mobiles', value: 'mobiles' },
  { label: 'Fashion', value: 'fashion' },
  { label: 'Sports', value: 'sports' },
  { label: 'Beauty', value: 'beauty' },
  { label: 'Accessories', value: 'accessories' },
]

function HomePage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [trendingTab, setTrendingTab] = useState('all')

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchProducts({ page_size: 24, ordering: '-created_at' })
      setProducts(data.results)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load products from the server.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchProducts({ page_size: 24, ordering: '-created_at' })
      .then((data) => {
        if (active) {
          setProducts(data.results)
          setError('')
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load products from the server.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const trendingProducts =
    trendingTab === 'all'
      ? products.filter((p) => p.isFeatured).slice(0, 8)
      : products.filter((p) => p.category === trendingTab).slice(0, 4)

  const bestSellingProducts = [...products]
    .sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating)
    .slice(0, 4)

  const offerProducts = [...products]
    .filter((p) => p.discountPercentage > 0 && p.inStock)
    .sort((a, b) => b.discountPercentage - a.discountPercentage)
    .slice(0, 4)

  const recentProducts = products.slice(0, 4)

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />

      <main>
        <HeroSection />

        <CategorySection />

        {loading ? (
          <section className="py-16">
            <div className="mx-auto flex max-w-7xl items-center justify-center gap-2.5 px-4 text-sm font-medium text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
              <span>Loading ShopSphere catalog...</span>
            </div>
          </section>
        ) : error ? (
          <section className="py-14">
            <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 px-6 py-8 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">Failed to load products</h2>
              <p className="mt-1 text-sm text-rose-700">{error}</p>
              <button
                type="button"
                onClick={loadProducts}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            </div>
          </section>
        ) : (
          <>
            <ProductSection
              id="trending"
              eyebrow="Popular Right Now"
              title="Trending Products"
              subtitle="Featured tech, fashion, and lifestyle picks live from ShopSphere."
              products={trendingProducts}
              viewAllHref="/products"
              viewAllLabel="Explore All"
              surface="white"
              tabs={TRENDING_TABS}
              activeTab={trendingTab}
              onTabChange={setTrendingTab}
            />

            <ProductSection
              id="best-sellers"
              eyebrow="Customer Favorites"
              title="Best-Selling Products"
              subtitle="Top-rated essentials across every department."
              products={bestSellingProducts}
              viewAllHref="/products"
              viewAllLabel="See All Products"
              surface="slate"
            />

            <SpecialOffersSection products={offerProducts} />

            <ProductSection
              id="recent"
              eyebrow="Just Landed"
              title="Recently Added Products"
              subtitle="Latest catalog additions across home, audio, wearables, and carry."
              products={recentProducts}
              viewAllHref="/products"
              viewAllLabel="View New Arrivals"
              surface="slate"
            />
          </>
        )}

        <NewsletterSection />
      </main>

      <Footer />
    </div>
  )
}

export default HomePage
