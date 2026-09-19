import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from './Avatar.jsx'
import { LogOutIcon, PlusIcon, XIcon } from './Icons.jsx'
import Logo from './Logo.jsx'

function Switch({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch-row" onClick={onChange}>
      <span>{label}</span>
      <span className="switch" aria-hidden="true" />
    </button>
  )
}

function NewRoomForm({ onCreate, onDone }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onCreate(name)
      onDone()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form className="new-room" onSubmit={submit}>
      <div className="new-room-row">
        <input
          aria-label="Room name"
          placeholder="Room name"
          maxLength={30}
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" disabled={busy || name.trim().length < 2}>Create</button>
      </div>
      {error && <p className="side-error" role="alert">{error}</p>}
    </form>
  )
}

/**
 * Left pane: brand, rooms, who is online here, settings and the account.
 * On narrow screens it is an off-canvas drawer controlled by `open`.
 */
export default function Sidebar({
  open,
  onClose,
  connected,
  rooms,
  currentSlug,
  onCreateRoom,
  isGuest,
  users,
  me,
  dark,
  onToggleTheme,
  soundOn,
  onToggleSound,
  onLogout,
}) {
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
      {open && <div className="side-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside id="chat-sidebar" className={`sidebar${open ? ' open' : ''}`} aria-label="Sidebar">
        <div className="side-top">
          <Link to="/" className="side-brand chat-back" title="Back to home">
            <Logo size={40} />
            <span className="side-brand-text">
              <strong>MyanChat</strong>
              <small>
                (Handsome) <span className="my" lang="my">မြန်ချက်</span>
              </small>
            </span>
          </Link>
          <button type="button" className="side-close" onClick={onClose} aria-label="Close menu">
            <XIcon size="1.3em" />
          </button>
        </div>

        <section className="side-rooms" aria-label="Rooms">
          <div className="side-heading">
            <h3>Rooms</h3>
            {!isGuest && (
              <button
                type="button"
                className="side-add"
                onClick={() => setCreating((c) => !c)}
                aria-expanded={creating}
                aria-label="New room"
                title="New room"
              >
                <PlusIcon size="1em" />
              </button>
            )}
          </div>
          {creating && <NewRoomForm onCreate={onCreateRoom} onDone={() => setCreating(false)} />}
          <ul>
            {rooms.map((room) => (
              <li key={room.slug}>
                <Link
                  to={`/chat/${room.slug}`}
                  className={`side-room-item${room.slug === currentSlug ? ' active' : ''}`}
                  aria-current={room.slug === currentSlug ? 'page' : undefined}
                >
                  <span className="side-room-hash" aria-hidden="true">#</span>
                  <span className="side-room-name">{room.name}</span>
                  {room.online > 0 && (
                    <span className="side-count" title={`${room.online} online`}>{room.online}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          {isGuest && (
            <p className="side-hint">
              <Link to="/register">Create an account</Link> to make your own rooms.
            </p>
          )}
        </section>

        <section className="side-online" aria-label="Online users">
          <h3>Online here{connected ? ` — ${users.length}` : ''}</h3>
          {connected ? (
            <ul>
              {users.map((u) => (
                <li key={u.name}>
                  <span className="side-avatar">
                    <Avatar name={u.name} size={32} />
                    <span className="side-presence-dot" />
                  </span>
                  <span className="presence-name">{u.name}</span>
                  {u.guest && <span className="guest-tag">guest</span>}
                  {u.name === me && <span className="presence-you">you</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="side-empty">Not connected</p>
          )}
        </section>

        <section className="side-settings" aria-label="Settings">
          <Switch label="Dark mode" checked={dark} onChange={onToggleTheme} />
          <Switch label="Sound alerts" checked={soundOn} onChange={onToggleSound} />
          <div className="side-account">
            <Link to="/profile" className="side-account-link" title="Your profile">
              <Avatar name={me} size={34} />
              <span className="presence-name">{me}</span>
              {isGuest && <span className="guest-tag">guest</span>}
            </Link>
            <button
              type="button"
              className="side-logout"
              onClick={onLogout}
              aria-label={isGuest ? 'Leave' : 'Log out'}
              title={isGuest ? 'Leave' : 'Log out'}
            >
              <LogOutIcon size="1.2em" />
            </button>
          </div>
        </section>
      </aside>
    </>
  )
}
