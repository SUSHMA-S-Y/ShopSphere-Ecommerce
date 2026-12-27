import { useCallback, useEffect, useMemo, useState } from 'react'
import api, {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from '../api/axios'
import { AuthContext } from './auth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getAccessToken()))

  const refreshProfile = useCallback(async () => {
    const { data } = await api.get('/accounts/profile/')
    setUser(data)
    return data
  }, [])

  // Hydrate authenticated session on app load
  useEffect(() => {
    let active = true
    if (!getAccessToken()) return undefined

    api
      .get('/accounts/profile/')
      .then((res) => {
        if (active) setUser(res.data)
      })
      .catch(() => {
        if (active) {
          clearAuthTokens()
          setUser(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Clear local auth state if token refresh fails anywhere in the app
  useEffect(() => {
    function handleAuthExpired() {
      clearAuthTokens()
      setUser(null)
    }
    window.addEventListener('auth:expired', handleAuthExpired)
    return () => window.removeEventListener('auth:expired', handleAuthExpired)
  }, [])

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/accounts/register/', payload)
    setAuthTokens({ access: data.access, refresh: data.refresh })
    setUser(data.user)
    return data.user
  }, [])

  const login = useCallback(async ({ identifier, password }) => {
    const { data } = await api.post('/accounts/login/', { identifier, password })
    setAuthTokens({ access: data.access, refresh: data.refresh })
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    const refresh = getRefreshToken()
    try {
      if (refresh) {
        await api.post('/accounts/logout/', { refresh })
      }
    } catch {
      // Always clear local session even if token was already expired/revoked
    } finally {
      clearAuthTokens()
      setUser(null)
    }
  }, [])

  const updateProfile = useCallback(async (payload) => {
    const { data } = await api.patch('/accounts/profile/', payload)
    setUser(data)
    return data
  }, [])

  const changePassword = useCallback(async (payload) => {
    const { data } = await api.post('/accounts/change-password/', payload)
    setAuthTokens({ access: data.access, refresh: data.refresh })
    return data
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: Boolean(user && (user.role === 'admin' || user.is_staff)),
      loading,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      refreshProfile,
    }),
    [user, loading, login, register, logout, updateProfile, changePassword, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
