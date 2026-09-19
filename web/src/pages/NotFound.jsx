import { Link } from 'react-router-dom'
import PageShell from '../components/PageShell.jsx'

export default function NotFound() {
  return (
    <PageShell>
      <div className="notfound">
        <p className="notfound-code" aria-hidden="true">404</p>
        <h1>Page not found</h1>
        <p className="lead">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <div className="profile-actions">
          <Link to="/" className="btn secondary">Go home</Link>
          <Link to="/chat" className="btn primary">Open chat</Link>
        </div>
      </div>
    </PageShell>
  )
}
