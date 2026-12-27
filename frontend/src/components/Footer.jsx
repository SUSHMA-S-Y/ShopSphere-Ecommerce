import { Link } from 'react-router-dom'
import { Globe, Headphones, Mail, MapPin, Phone } from 'lucide-react'
import { useStore } from '../context/store'
import Logo from './Logo'

const PAYMENT_METHODS = ['Visa', 'Mastercard', 'Amex', 'UPI', 'PayPal', 'Apple Pay']
const CURRENT_YEAR = new Date().getFullYear()

function Footer() {
  const { categories } = useStore()

  return (
    <footer id="footer" className="bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand summary */}
          <div className="lg:col-span-4">
            <Logo dark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              ShopSphere brings together trusted flagship tech, modern apparel, home appliances,
              and everyday essentials with reliable delivery and transparent pricing.
            </p>
            <div className="mt-5 space-y-2 text-xs text-slate-400">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                350 Fifth Avenue, Suite 4200, New York, NY
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-slate-500" />
                +1 (800) 555-0194
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-slate-500" />
                support@shopsphere.example
              </p>
            </div>
          </div>

          {/* Categories column */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Shop</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* More links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/products" className="text-slate-400 transition-colors hover:text-white">
                  All Products
                </Link>
              </li>
              <li>
                <a href="#trending" className="text-slate-400 transition-colors hover:text-white">
                  Trending Now
                </a>
              </li>
              <li>
                <a href="#best-sellers" className="text-slate-400 transition-colors hover:text-white">
                  Best Sellers
                </a>
              </li>
              <li>
                <a href="#special-offers" className="text-slate-400 transition-colors hover:text-white">
                  Special Offers
                </a>
              </li>
              <li>
                <a href="#recent" className="text-slate-400 transition-colors hover:text-white">
                  New Arrivals
                </a>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Customer Care</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="#footer" className="text-slate-400 transition-colors hover:text-white">
                  Help Center
                </a>
              </li>
              <li>
                <a href="#footer" className="text-slate-400 transition-colors hover:text-white">
                  Track Your Order
                </a>
              </li>
              <li>
                <a href="#footer" className="text-slate-400 transition-colors hover:text-white">
                  Returns & Refunds
                </a>
              </li>
              <li>
                <a href="#footer" className="text-slate-400 transition-colors hover:text-white">
                  Shipping Info
                </a>
              </li>
              <li>
                <a href="#footer" className="text-slate-400 transition-colors hover:text-white">
                  Warranty Claims
                </a>
              </li>
            </ul>
          </div>

          {/* Support badge */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Support</h3>
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-800/60 p-4">
              <div className="flex items-center gap-2 text-white">
                <Headphones className="h-4 w-4 text-blue-400" />
                <span className="text-xs font-semibold">24/7 Care Desk</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Dedicated specialists available every day for order assistance and product advice.
              </p>
              <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                <Globe className="h-3.5 w-3.5 text-blue-400" />
                English (USD)
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-7 sm:flex-row">
          <p className="text-xs text-slate-400">
            © {CURRENT_YEAR} ShopSphere Inc. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {PAYMENT_METHODS.map((method) => (
              <span
                key={method}
                className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-slate-300"
              >
                {method}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <a href="#footer" className="hover:text-white">
              Privacy
            </a>
            <a href="#footer" className="hover:text-white">
              Terms
            </a>
            <a href="#footer" className="hover:text-white">
              Cookies
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
