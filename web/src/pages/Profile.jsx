import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import Avatar from '../components/Avatar.jsx'
import { LogOutIcon } from '../components/Icons.jsx'
import PageShell from '../components/PageShell.jsx'
import { api } from '../lib/api.js'

export default function Profile() {
  const { user, logout } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const since = user.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
    : null

  async function changePassword(e) {
    e.preventDefault()
    setError('')
    setDone(false)
    setBusy(true)
    try {
      await api('/auth/password', { method: 'POST', body: { current_password: current, new_password: next } })
      setDone(true)
      setCurrent('')
      setNext('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (user.guest) {
    return (
      <PageShell>
        <div className="profile-head">
          <Avatar name={user.username} size={72} />
          <div>
            <h1>{user.username}</h1>
            <p className="lead">Chatting as a guest</p>
          </div>
        </div>
        <p className="profile-guest">
          Guests have no password and can&apos;t create rooms. Create an account to keep this name, make your own
          rooms and sign in from any device.
        </p>
        <div className="profile-actions">
          <Link to="/register" className="btn primary">Create account</Link>
          <Link to="/chat" className="btn secondary">Back to chat</Link>
          <button type="button" className="btn danger" onClick={logout}>
            <LogOutIcon size="1.1em" /> Leave
          </button>
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <div className="profile-head">
        <Avatar name={user.username} size={72} />
        <div>
          <h1>{user.username}</h1>
          {since && <p className="lead">Member since {since}</p>}
        </div>
      </div>

      <h2>Change password</h2>
      <form onSubmit={changePassword} noValidate>
        <div className="field">
          <label htmlFor="current">Current password</label>
          <input
            id="current"
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
            maxLength={128}
          />
        </div>
        <div className="field">
          <label htmlFor="next">New password</label>
          <input
            id="next"
            type="password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            autoComplete="new-password"
            maxLength={128}
          />
          <span className="hint">At least 8 characters.</span>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {done && <p className="form-ok" role="status">Password updated.</p>}
        <button type="submit" className="btn primary" disabled={busy || !current || !next}>
          {busy ? 'Saving…' : 'Update password'}
        </button>
      </form>

      <div className="profile-actions">
        <Link to="/chat" className="btn secondary">Back to chat</Link>
        <button type="button" className="btn danger" onClick={logout}>
          <LogOutIcon size="1.1em" /> Log out
        </button>
      </div>
    </PageShell>
  )
}
