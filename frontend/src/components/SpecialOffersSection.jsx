import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, Flame } from 'lucide-react'
import { PROMO_BANNERS } from '../data/mockData'
import ProductCard from './ProductCard'

function formatTime(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  return [hrs, mins, secs].map((val) => String(val).padStart(2, '0'))
}

function SpecialOffersSection({ products }) {
  // 8 hours, 42 minutes, 19 seconds countdown for Flash Deals
  const [secondsLeft, setSecondsLeft] = useState(8 * 3600 + 42 * 60 + 19)

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 8 * 3600))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const [hours, minutes, seconds] = formatTime(secondsLeft)

  return (
    <section id="special-offers" className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header with live countdown timer */}
        <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
                Limited Time
              </p>
              <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Special Offers & Flash Deals
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Clock className="h-4 w-4 text-slate-500" />
              <span>Ends in</span>
            </div>
            <div className="tabular-nums flex items-center gap-1.5 text-sm font-bold text-white">
              <span className="rounded-lg bg-slate-900 px-2.5 py-1.5">{hours}</span>
              <span className="text-slate-400">:</span>
              <span className="rounded-lg bg-slate-900 px-2.5 py-1.5">{minutes}</span>
              <span className="text-slate-400">:</span>
              <span className="rounded-lg bg-slate-900 px-2.5 py-1.5">{seconds}</span>
            </div>
            <Link
              to="/products?filter=offer"
              className="ml-1 hidden items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-800 md:inline-flex"
            >
              All Deals
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Two crisp flat promotional banners */}
        <div className="mb-8 grid gap-4 md:grid-cols-2 md:gap-5">
          {PROMO_BANNERS.map((banner) => (
            <Link
              key={banner.id}
              to={banner.href}
              className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 ${banner.bgClass} p-6 transition-all duration-200 hover:border-slate-300 hover:shadow-md sm:flex-row sm:items-center sm:p-7`}
            >
              <div className="max-w-xs">
                <span className="inline-block rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
                  {banner.tag}
                </span>
                <p className={`mt-3 text-xs font-semibold uppercase tracking-wider ${banner.eyebrowClass}`}>
                  {banner.eyebrow}
                </p>
                <h3 className="font-display mt-1 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
                  {banner.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {banner.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 transition-transform group-hover:translate-x-0.5">
                  {banner.cta}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-5 shrink-0 sm:mt-0 sm:ml-6">
                <img
                  src={banner.image}
                  alt={banner.title}
                  className="h-36 w-full rounded-xl border border-slate-200/80 bg-white object-cover transition-transform duration-300 group-hover:scale-105 sm:h-40 sm:w-40"
                />
              </div>
            </Link>
          ))}
        </div>

        {/* Flash Deal Product Cards with Claim Progress */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} showProgress />
          ))}
        </div>
      </div>
    </section>
  )
}

export default SpecialOffersSection
