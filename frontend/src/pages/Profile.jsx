import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react'
import { useAuth } from '../context/auth'
import { useStore } from '../context/store'
import { extractApiError, extractFieldErrors } from '../api/errors'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

function Profile() {
  const navigate = useNavigate()
  const { user, isAdmin, updateProfile, changePassword, logout } = useAuth()
  const { showToast } = useStore()

  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone_number: user?.phone_number || '',
  })
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' })

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' })
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleProfileSubmit(event) {
    event.preventDefault()
    setProfileStatus({ type: '', message: '' })
    setProfileSaving(true)
    try {
      await updateProfile({
        first_name: profileForm.first_name.trim(),
        last_name: profileForm.last_name.trim(),
        phone_number: profileForm.phone_number.trim(),
      })
      setProfileStatus({ type: 'success', message: 'Profile updated successfully.' })
      showToast('Profile saved', 'success')
    } catch (error) {
      setProfileStatus({
        type: 'error',
        message: extractApiError(error, 'Failed to update profile.'),
      })
    } finally {
      setProfileSaving(false)
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()
    setPasswordStatus({ type: '', message: '' })
    const nextErrs = {}
    if (!passwordForm.current_password) {
      nextErrs.current_password = 'Enter your current password.'
    }
    if (!passwordForm.new_password || passwordForm.new_password.length < 8) {
      nextErrs.new_password = 'New password must be at least 8 characters.'
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      nextErrs.confirm_password = 'New passwords do not match.'
    }
    setPasswordErrors(nextErrs)
    if (Object.keys(nextErrs).length > 0) return

    setPasswordSaving(true)
    try {
      await changePassword(passwordForm)
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' })
      setPasswordStatus({
        type: 'success',
        message: 'Password changed securely. Previous sessions were revoked.',
      })
      showToast('Password updated', 'success')
    } catch (error) {
      setPasswordErrors(extractFieldErrors(error))
      setPasswordStatus({
        type: 'error',
        message: extractApiError(error, 'Could not change password.'),
      })
    } finally {
      setPasswordSaving(false)
    }
  }

  async function handleLogout() {
    setLoggingOut(true)
    await logout()
    showToast('Signed out of ShopSphere')
    navigate('/login', { replace: true })
  }

  const displayName = user?.full_name || user?.username || 'ShopSphere Member'
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Account Header */}
        <section className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-700 text-xl font-bold text-white">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-slate-900">{displayName}</h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isAdmin ? 'bg-amber-50 text-amber-800' : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {isAdmin ? 'Administrator' : 'Customer'}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-500">
                @{user?.username} · {user?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            Sign Out
          </button>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Edit Profile Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center gap-2">
              <UserIcon className="h-5 w-5 text-blue-700" />
              <h2 className="font-display text-lg font-bold text-slate-900">Profile Details</h2>
            </div>

            {profileStatus.message && (
              <div
                className={`mb-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                  profileStatus.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {profileStatus.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{profileStatus.message}</span>
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-first" className="mb-1 block text-xs font-semibold text-slate-700">
                    First Name
                  </label>
                  <input
                    id="prof-first"
                    type="text"
                    value={profileForm.first_name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, first_name: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label htmlFor="prof-last" className="mb-1 block text-xs font-semibold text-slate-700">
                    Last Name
                  </label>
                  <input
                    id="prof-last"
                    type="text"
                    value={profileForm.last_name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, last_name: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prof-email" className="mb-1 block text-xs font-semibold text-slate-700">
                  Email (read-only)
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="mb-1 block text-xs font-semibold text-slate-700">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={profileForm.phone_number}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone_number: e.target.value }))}
                  placeholder="+1 555-0194"
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {profileSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </button>
            </form>
          </section>

          {/* Change Password Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-blue-700" />
              <h2 className="font-display text-lg font-bold text-slate-900">Change Password</h2>
            </div>

            {passwordStatus.message && (
              <div
                className={`mb-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                  passwordStatus.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {passwordStatus.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{passwordStatus.message}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label htmlFor="pw-current" className="mb-1 block text-xs font-semibold text-slate-700">
                  Current Password
                </label>
                <input
                  id="pw-current"
                  type="password"
                  autoComplete="current-password"
                  value={passwordForm.current_password}
                  onChange={(e) => {
                    setPasswordForm((p) => ({ ...p, current_password: e.target.value }))
                    if (passwordErrors.current_password) {
                      setPasswordErrors((p) => ({ ...p, current_password: '' }))
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {passwordErrors.current_password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {passwordErrors.current_password}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="pw-new" className="mb-1 block text-xs font-semibold text-slate-700">
                  New Password
                </label>
                <input
                  id="pw-new"
                  type="password"
                  autoComplete="new-password"
                  value={passwordForm.new_password}
                  onChange={(e) => {
                    setPasswordForm((p) => ({ ...p, new_password: e.target.value }))
                    if (passwordErrors.new_password) {
                      setPasswordErrors((p) => ({ ...p, new_password: '' }))
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {passwordErrors.new_password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {passwordErrors.new_password}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="pw-confirm" className="mb-1 block text-xs font-semibold text-slate-700">
                  Confirm New Password
                </label>
                <input
                  id="pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={passwordForm.confirm_password}
                  onChange={(e) => {
                    setPasswordForm((p) => ({ ...p, confirm_password: e.target.value }))
                    if (passwordErrors.confirm_password) {
                      setPasswordErrors((p) => ({ ...p, confirm_password: '' }))
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {passwordErrors.confirm_password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {passwordErrors.confirm_password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={passwordSaving}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {passwordSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Update Password
              </button>
            </form>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default Profile
