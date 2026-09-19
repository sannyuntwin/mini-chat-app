import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import ChatPreview from '../components/ChatPreview.jsx'
import {
  ArrowRightIcon,
  ClockIcon,
  GlobeIcon,
  MessageIcon,
  MonitorIcon,
  PhoneIcon,
  SmileIcon,
  UsersIcon,
} from '../components/Icons.jsx'
import Logo from '../components/Logo.jsx'
import './Landing.css'

const FEATURES = [
  { Icon: MessageIcon, color: '#34b86a', title: 'Real-time Chat', text: 'Chat in rooms, instantly.' },
  { Icon: UsersIcon, color: '#3b82f6', title: "See Who's Online", text: 'Live presence, typing and join notices.' },
  { Icon: ClockIcon, color: '#8b6cf0', title: 'Never Miss Out', text: 'Recent history loads when you join.' },
  { Icon: MonitorIcon, color: '#ef5b73', title: 'Cross-Platform', text: 'Use it on web and mobile browsers.' },
  { Icon: SmileIcon, color: '#f5a524', title: 'Simple & Easy', text: 'No email needed. Just a username.' },
]

export default function Landing() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()

  return (
    <div className="landing">
      <div className="landing-bg" aria-hidden="true" />

      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="brand">
              <Logo size={96} />
              <div>
                <h1>
                  MyanChat
                  <span className="brand-sub">
                    <span>(Handsome)</span>
                    <span className="my" lang="my">မြန်ချက်</span>
                  </span>
                </h1>
                <p className="tagline">Small Chats. Big Connections.</p>
              </div>
            </div>
            <p className="lead">A simple and modern chat system for everyone — on web and mobile.</p>
          </div>

          <div className="hero-side">
            <p className="script-tag">
              Stay connected
              <br />
              anytime, anywhere
            </p>

            <div className="join-card">
              {loading ? (
                <p className="join-hint">Checking your sign-in…</p>
              ) : user ? (
                <>
                  <p className="join-title">
                    Welcome back, <strong>{user.username}</strong>
                    {user.guest && <span className="guest-tag">guest</span>}
                  </p>
                  <div className="join-actions">
                    <Link to="/chat" className="join-btn primary">
                      Open chat <ArrowRightIcon size="1.1em" />
                    </Link>
                    <Link to={user.guest ? '/register' : '/profile'} className="join-btn secondary">
                      {user.guest ? 'Create account' : 'Profile'}
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="join-title">Join the conversation</p>
                  <div className="join-actions">
                    <Link to="/register" className="join-btn primary">
                      Create account <ArrowRightIcon size="1.1em" />
                    </Link>
                    <Link to="/login" className="join-btn secondary">Sign in</Link>
                  </div>
                  <p className="join-hint">
                    No email needed. Or <Link to="/guest" className="join-link">continue as a guest</Link>.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="showcase-outer">
          <div className="showcase">
            <div className="laptop">
              <div className="laptop-screen">
                <ChatPreview />
              </div>
              <div className="laptop-base" />
            </div>

            <div className="phone">
              <ChatPreview />
            </div>

            <div className="badge web">
              <span className="badge-icon"><GlobeIcon size="100%" /></span>
              <span>
                <small>Works on</small>
                <strong>Web</strong>
              </span>
            </div>
            <div className="badge mobile">
              <span className="badge-icon"><PhoneIcon size="100%" /></span>
              <span>
                <small>Made for</small>
                <strong>Mobile</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="features-wrap" aria-label="Features">
        <div className="features">
          {FEATURES.map(({ Icon, color, title, text }) => (
            <div key={title} className="feature">
              <div className="feature-icon" style={{ background: color }}>
                <Icon size="46%" />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="cta-band">
        <div className="cta-inner">
          <p className="cta-script">Chat Made Simple</p>
          <button type="button" className="cta-btn" onClick={() => navigate('/chat')}>
            <span className="cta-btn-icon"><MessageIcon size="60%" /></span>
            Start Chatting Now
            <ArrowRightIcon size="1.2em" />
          </button>
        </div>
        <p className="cta-legal">
          <Link to="/privacy">Privacy</Link>
        </p>
      </footer>
    </div>
  )
}
