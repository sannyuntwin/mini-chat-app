import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import '../components/Pages.css'
import { useAuth } from './useAuth.js'

function Splash() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 2500)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="splash" role="status">
      <div className="splash-spinner" aria-hidden="true" />
      <p>{slow ? 'Waking up the server, this can take a few seconds…' : 'Loading…'}</p>
    </div>
  )
}

/** Renders children only for a signed-in user; otherwise sends them to sign in and back. */
export default function RequireAuth({ children }) {
  const { user, token, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Splash />
  // A saved token with no user means the server couldn't be reached to check it
  if (!user) return <Navigate to="/login" state={{ from: location, offline: Boolean(token) }} replace />
  return children
}
