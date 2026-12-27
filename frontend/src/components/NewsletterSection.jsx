import { useState } from 'react'
import { CheckCircle2, Mail } from 'lucide-react'
import { useStore } from '../context/store'

function NewsletterSection() {
  const { showToast } = useStore()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    const trimmed = email.trim()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }
    setError('')
    setSubscribed(true)
    showToast('Subscribed to ShopSphere updates!', 'success')
  }

  return (
    <section className="border-t border-slate-200 bg-slate-50 py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl border border-slate-200 bg-white px-6 py-8 sm:px-10 sm:py-10 lg:flex-row lg:items-center">
          <div className="max-w-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Mail className="h-3.5 w-3.5" />
              Newsletter
            </span>
            <h2 className="font-display mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Get early access to drops and exclusive member deals.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Join 120,000+ shoppers receiving weekly product launches, price drops, and curated
              seasonal edits. No spam, unsubscribe anytime.
            </p>
          </div>

          <div className="w-full max-w-md">
            {subscribed ? (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold">You’re on the list!</p>
                  <p className="mt-0.5 text-xs text-emerald-800">
                    We sent your welcome perk to <strong>{email}</strong>.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="Enter your email address"
                    aria-label="Email address for newsletter"
                    className={`h-11 flex-1 rounded-xl border bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      error
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
                        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
                    }`}
                  />
                  <button
                    type="submit"
                    className="h-11 shrink-0 rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
                  >
                    Subscribe
                  </button>
                </div>
                {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
                <p className="mt-2.5 text-[11px] text-slate-500">
                  By subscribing, you agree to ShopSphere’s Terms of Service and Privacy Policy.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default NewsletterSection
