import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api.js'
import { getItem, removeItem, setItem, TOKEN_KEY } from '../lib/storage.js'
import { AuthContext } from './useAuth.js'

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getItem(TOKEN_KEY) || null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(token)) // checking a saved token

  const logout = useCallback(() => {
    removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }, [])

  const signIn = useCallback((session) => {
    setItem(TOKEN_KEY, session.token)
    setToken(session.token)
    setUser(session.user)
    setLoading(false)
  }, [])

  // On load, confirm the saved token still works and fetch who it belongs to
  useEffect(() => {
    if (!token || user) return
    const abort = new AbortController()
    api('/auth/me', { token, signal: abort.signal })
      .then(setUser)
      .catch((err) => {
        if (err.name === 'AbortError') return
        // Only an explicit rejection signs the user out; a server that is down keeps the token
        if (err.status === 401) logout()
      })
      .finally(() => !abort.signal.aborted && setLoading(false))
    return () => abort.abort()
  }, [token, user, logout])

  const value = useMemo(() => ({ user, token, loading, signIn, logout }), [user, token, loading, signIn, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
