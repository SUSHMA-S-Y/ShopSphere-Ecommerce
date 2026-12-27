import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuth } from '../context/auth'
import { useStore } from '../context/store'
import { extractApiError, extractFieldErrors } from '../api/errors'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Logo from '../components/Logo'

function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const { showToast } = useStore()

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    phone_number: '',
    password: '',
    password_confirm: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  function validate() {
    const next = {}
    if (!form.username.trim() || form.username.trim().length < 3) {
      next.username = 'Username must be at least 3 characters.'
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.'
    }
    if (!form.password || form.password.length < 8) {
      next.password = 'Password must be at least 8 characters.'
    }
    if (form.password !== form.password_confirm) {
      next.password_confirm = 'Passwords do not match.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      const user = await register({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        phone_number: form.phone_number.trim(),
        password: form.password,
        password_confirm: form.password_confirm,
      })
      showToast(`Account created! Welcome, ${user.first_name || user.username}.`, 'success')
      navigate('/profile', { replace: true })
    } catch (error) {
      const fieldErrs = extractFieldErrors(error)
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs)
      }
      setFormError(extractApiError(error, 'Could not create your account. Check the fields below.'))
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = (field) =>
    `h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
      errors[field]
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
        : 'border-slate-200 focus:border-blue-600 focus:ring-blue-100'
    }`

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto flex max-w-lg flex-col justify-center px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo />
            <h1 className="font-display mt-5 text-2xl font-bold tracking-tight text-slate-900">
              Create your ShopSphere account
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Start saving favorites, tracking orders, and checking out faster.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-first-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  First Name
                </label>
                <input
                  id="reg-first-name"
                  type="text"
                  value={form.first_name}
                  onChange={(e) => updateField('first_name', e.target.value)}
                  placeholder="Alex"
                  className={inputClass('first_name')}
                />
              </div>
              <div>
                <label htmlFor="reg-last-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Last Name
                </label>
                <input
                  id="reg-last-name"
                  type="text"
                  value={form.last_name}
                  onChange={(e) => updateField('last_name', e.target.value)}
                  placeholder="Morgan"
                  className={inputClass('last_name')}
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-username" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Username *
              </label>
              <input
                id="reg-username"
                type="text"
                autoComplete="username"
                value={form.username}
                onChange={(e) => updateField('username', e.target.value)}
                placeholder="alexmorgan"
                className={inputClass('username')}
              />
              {errors.username && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.username}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="alex@example.com"
                className={inputClass('email')}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-phone" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Phone Number <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={form.phone_number}
                onChange={(e) => updateField('phone_number', e.target.value)}
                placeholder="+1 555-0194"
                className={inputClass('phone_number')}
              />
              {errors.phone_number && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.phone_number}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="Min. 8 characters"
                    className={`${inputClass('password')} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-password-confirm" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Confirm Password *
                </label>
                <input
                  id="reg-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password_confirm}
                  onChange={(e) => updateField('password_confirm', e.target.value)}
                  placeholder="Re-enter password"
                  className={inputClass('password_confirm')}
                />
                {errors.password_confirm && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.password_confirm}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default Register
