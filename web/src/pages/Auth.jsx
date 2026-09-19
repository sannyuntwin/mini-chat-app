import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import PageShell from '../components/PageShell.jsx'
import { api } from '../lib/api.js'

const COPY = {
  login: {
    title: 'Welcome back',
    lead: 'Sign in to keep chatting.',
    submit: 'Sign in',
    switchText: 'New here?',
    switchLink: '/register',
    switchLabel: 'Create an account',
  },
  register: {
    title: 'Create your account',
    lead: 'Pick a username and a password. No email needed.',
    submit: 'Create account',
    switchText: 'Already have an account?',
    switchLink: '/login',
    switchLabel: 'Sign in',
  },
}

export default function Auth({ mode }) {
  const copy = COPY[mode]
  const registering = mode === 'register'
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/chat'

  // a guest registering keeps the name they've been using unless they change it
  const [username, setUsername] = useState(registering && user?.guest ? user.username : '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(location.state?.offline
    ? "We couldn't reach the server to check your saved sign-in. Sign in again, or try later."
    : '')
  const [busy, setBusy] = useState(false)

  if (user && !user.guest) return <Navigate to={from} replace />

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (registering && password !== confirm) {
      setError("The passwords don't match")
      return
    }
    setBusy(true)
    try {
      // Registering sends the saved token: a guest is allowed to register their own guest name.
      // Signing in must not send it.
      const auth = registering ? {} : { token: null }
      const session = await api(`/auth/${mode}`, { method: 'POST', body: { username, password }, ...auth })
      signIn(session)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <PageShell>
      <h1>{copy.title}</h1>
      <p className="lead">
        {registering && user?.guest ? `You're chatting as a guest. Create an account to keep the name ${user.username}.` : copy.lead}
      </p>

      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            maxLength={20}
            required
            autoFocus
            aria-invalid={Boolean(error)}
          />
          {registering && <span className="hint">2–20 characters, any language.</span>}
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={registering ? 'new-password' : 'current-password'}
            maxLength={128}
            required
            aria-invalid={Boolean(error)}
          />
          {registering && <span className="hint">At least 8 characters.</span>}
        </div>

        {registering && (
          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <input
              id="confirm"
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              maxLength={128}
              required
            />
          </div>
        )}

        <label className="check">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
          Show password
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button type="submit" className="btn primary block" disabled={busy || !username || !password}>
          {busy ? 'Please wait…' : copy.submit}
        </button>
      </form>

      <p className="auth-switch">
        {copy.switchText} <Link to={copy.switchLink} state={location.state}>{copy.switchLabel}</Link>
      </p>
      {!user && (
        <p className="auth-switch">
          or <Link to="/guest">continue as a guest</Link>
        </p>
      )}
    </PageShell>
  )
}
