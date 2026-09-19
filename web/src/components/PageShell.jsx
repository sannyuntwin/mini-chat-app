import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import Logo from './Logo.jsx'
import './Pages.css'

/** Frame for the simple pages (sign in, profile, privacy, 404): brand, nav, footer. */
export default function PageShell({ children, wide = false }) {
  const { user } = useAuth()

  return (
    <div className="page">
      <header className="page-header">
        <Link to="/" className="page-brand">
          <Logo size={36} />
          <span>
            MyanChat <small>(Handsome)</small>
          </span>
        </Link>
        <nav className="page-nav" aria-label="Main">
          {user ? (
            <>
              <Link to="/chat" className="nav-link">Open chat</Link>
              {user.guest ? (
                <Link to="/register" className="nav-link primary">Create account</Link>
              ) : (
                <Link to="/profile" className="nav-link primary">{user.username}</Link>
              )}
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">Sign in</Link>
              <Link to="/register" className="nav-link primary">Create account</Link>
            </>
          )}
        </nav>
      </header>

      <main className="page-main">
        <div className={`card${wide ? ' wide' : ''}`}>{children}</div>
      </main>

      <footer className="page-footer">
        <Link to="/privacy">Privacy</Link>
      </footer>
    </div>
  )
}
