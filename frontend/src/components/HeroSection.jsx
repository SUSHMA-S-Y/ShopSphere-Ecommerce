import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  Truck,
  Wallet,
} from 'lucide-react'
import { HERO_SLIDES, SIDE_HIGHLIGHTS } from '../data/mockData'

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: 'Free Express Delivery',
    subtitle: 'On orders over $49 nationwide',
  },
  {
    icon: ShieldCheck,
    title: '100% Authentic Brands',
    subtitle: 'Verified sellers & warranty',
  },
  {
    icon: RotateCcw,
    title: '30-Day Easy Returns',
    subtitle: 'Hassle-free pickup & refunds',
  },
  {
    icon: Wallet,
    title: 'Secure Checkout',
    subtitle: 'Encrypted card, UPI & wallet',
  },
]

function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 6500)
    return () => clearInterval(timer)
  }, [isPaused])

  const slide = HERO_SLIDES[activeIndex]

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length)
  }

  return (
    <section className="bg-white pt-4 pb-6 sm:pt-6 sm:pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Primary Promotional Banner */}
          <div
            className={`relative overflow-hidden rounded-2xl border border-slate-200 ${slide.surface} lg:col-span-8 xl:col-span-9`}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="grid min-h-[360px] items-center sm:min-h-[420px] lg:min-h-[440px]">
              {/* Background editorial image positioned cleanly right */}
              <img
                key={slide.id}
                src={slide.image}
                alt={slide.imageAlt}
                className="animate-fade-in absolute inset-0 h-full w-full object-cover object-right"
              />

              {/* Subtle flat white/neutral scrim on mobile & tablet for guaranteed text legibility */}
              <div className="absolute inset-0 bg-white/80 sm:bg-white/65 lg:bg-transparent lg:backdrop-blur-none" />
              <div className="absolute inset-y-0 left-0 hidden w-[56%] bg-white/88 lg:block" />

              {/* Content Overlay */}
              <div className="relative z-10 max-w-xl px-6 py-10 sm:px-10 lg:px-12">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-blue-700 px-3 py-1 text-xs font-semibold text-white">
                    {slide.highlight}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    {slide.eyebrow}
                  </span>
                </div>

                <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem]">
                  {slide.title}
                </h1>

                <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
                  {slide.description}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to={slide.primaryHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
                  >
                    Shop Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  {slide.secondaryHref.startsWith('#') ? (
                    <a
                      href={slide.secondaryHref}
                      className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                    >
                      {slide.secondaryCta}
                    </a>
                  ) : (
                    <Link
                      to={slide.secondaryHref}
                      className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                    >
                      {slide.secondaryCta}
                    </Link>
                  )}
                </div>

                <p className="mt-5 text-xs font-medium text-slate-500">{slide.priceNote}</p>
              </div>
            </div>

            {/* Carousel Controls */}
            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2 sm:bottom-5 sm:right-5">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                aria-label="Next slide"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Slide Indicators */}
            <div className="absolute bottom-5 left-6 z-20 flex items-center gap-1.5 sm:left-10 lg:left-12">
              {HERO_SLIDES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}: ${item.eyebrow}`}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    idx === activeIndex ? 'w-7 bg-blue-700' : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Right Side Deal Highlight Stack (Amazon / Flipkart merchandising) */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1 xl:col-span-3">
            {SIDE_HIGHLIGHTS.map((card) => (
              <Link
                key={card.id}
                to={card.href}
                className={`group flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 ${card.bg} p-5 transition-all duration-200 hover:border-slate-300 hover:shadow-md`}
              >
                <div>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${card.accent}`}>
                    {card.eyebrow}
                  </span>
                  <h2 className="font-display mt-1 text-lg font-bold leading-snug text-slate-900">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-slate-600">{card.subtitle}</p>
                </div>

                <div className="mt-3 flex items-end justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 transition-transform group-hover:translate-x-0.5">
                    Explore <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                  <img
                    src={card.image}
                    alt={card.title}
                    className="h-24 w-24 rounded-xl border border-slate-200/70 bg-white object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Clean 4-column Trust Bar */}
        <div className="mt-5 grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 lg:grid-cols-4 lg:divide-x lg:divide-slate-200 lg:gap-0">
          {TRUST_ITEMS.map(({ icon: Icon, title, subtitle }) => (
            <div key={title} className="flex items-center gap-3 lg:justify-center lg:px-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 border border-slate-200">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 sm:text-sm">{title}</p>
                <p className="truncate text-[11px] text-slate-500 sm:text-xs">{subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default HeroSection
