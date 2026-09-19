import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import PageShell from '../components/PageShell.jsx'
import { api } from '../lib/api.js'

/** Chat without an account: pick a name (or get a random one) and go. */
export default function Guest() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/chat" replace />

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const session = await api('/auth/guest', { method: 'POST', body: { username: name }, token: null })
      signIn(session)
      navigate('/chat', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <PageShell>
      <h1>Continue as a guest</h1>
      <p className="lead">No account needed. Pick a name, or leave it empty for a random one.</p>

      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="guest-name">Name (optional)</label>
          <input
            id="guest-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sunny"
            autoComplete="nickname"
            maxLength={20}
            autoFocus
            aria-invalid={Boolean(error)}
          />
          <span className="hint">2–20 characters, any language. Names of registered users can&apos;t be used.</span>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button type="submit" className="btn primary block" disabled={busy}>
          {busy ? 'Please wait…' : 'Start chatting'}
        </button>
      </form>

      <ul className="guest-notes">
        <li>Your messages are marked <span className="guest-tag">guest</span> so people know the name isn&apos;t verified.</li>
        <li>Guests can chat in any room, but can&apos;t create rooms.</li>
      </ul>

      <p className="auth-switch">
        Want to keep your name? <Link to="/register">Create an account</Link> · <Link to="/login">Sign in</Link>
      </p>
    </PageShell>
  )
}
