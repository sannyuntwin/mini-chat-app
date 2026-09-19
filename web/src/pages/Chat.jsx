import { useCallback, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import EmojiButton from '../components/EmojiButton.jsx'
import { MenuIcon, SendIcon } from '../components/Icons.jsx'
import MessageList from '../components/MessageList.jsx'
import Sidebar from '../components/Sidebar.jsx'
import { useChatSocket } from '../hooks/useChatSocket.js'
import { useNotifier } from '../hooks/useNotifier.js'
import { useRooms } from '../hooks/useRooms.js'
import { useTheme } from '../hooks/useTheme.js'
import { api } from '../lib/api.js'
import { typingLabel } from '../lib/format.js'
import './Chat.css'

const MAX_MESSAGE = 500
const STATUS_LABEL = {
  connected: 'Connected',
  connecting: 'Connecting...',
  disconnected: 'Disconnected',
}

/** One room's view. Keyed by slug below, so every room starts with fresh state. */
function ChatRoom({ slug }) {
  const { user, token, logout } = useAuth()
  const navigate = useNavigate()
  const me = user.username

  const [draft, setDraft] = useState('')
  const [menuOpen, setMenuOpen] = useState(false) // drawer; closes on room change since the view remounts
  const msgRef = useRef(null)

  const { theme, toggle: toggleTheme } = useTheme()
  const { rooms, refresh: refreshRooms } = useRooms(token)
  const roomName = rooms.find((r) => r.slug === slug)?.name ?? slug
  const { muted, toggleMuted, notify, prime } = useNotifier(`${roomName} · MyanChat`)
  const { status, items, presence, typing, sendMessage, sendTyping } = useChatSocket({
    slug,
    token,
    onLiveMessage: (msg) => {
      if (msg.username !== me) notify()
    },
    onAuthError: logout, // token rejected: RequireAuth then sends us to sign in
    onMissingRoom: () => navigate('/chat/general', { replace: true }),
  })
  const connected = status === 'connected'
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  async function createRoom(name) {
    const room = await api('/rooms', { method: 'POST', body: { name } })
    await refreshRooms()
    navigate(`/chat/${room.slug}`)
  }

  function submit() {
    const text = draft.trim()
    if (!text) return
    prime()
    if (sendMessage(text)) {
      setDraft('')
      msgRef.current?.focus()
    }
  }

  const insertEmoji = useCallback(
    (emoji) => {
      const el = msgRef.current
      const start = el?.selectionStart ?? draft.length
      const end = el?.selectionEnd ?? draft.length
      setDraft((draft.slice(0, start) + emoji + draft.slice(end)).slice(0, MAX_MESSAGE))
      requestAnimationFrame(() => {
        el?.focus()
        el?.setSelectionRange(start + emoji.length, start + emoji.length)
      })
    },
    [draft],
  )

  return (
    <div className="chat-page" data-theme={theme}>
      <div className="chat-app">
        <Sidebar
          open={menuOpen}
          onClose={closeMenu}
          connected={connected}
          rooms={rooms}
          currentSlug={slug}
          onCreateRoom={createRoom}
          isGuest={user.guest}
          users={presence}
          me={me}
          dark={theme === 'dark'}
          onToggleTheme={toggleTheme}
          soundOn={!muted}
          onToggleSound={toggleMuted}
          onLogout={logout}
        />

        <main className="chat-main">
          <header className="chat-header">
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="chat-sidebar"
            >
              <MenuIcon size="1.4em" />
            </button>
            <div className="room-avatar" aria-hidden="true">#</div>
            <div className="room-info">
              <h2>{roomName}</h2>
              <span className="room-sub">{connected ? `${presence.length} online` : STATUS_LABEL[status]}</span>
            </div>
            <div className="chat-status">
              <span className={`chat-status-dot${connected ? '' : ' disconnected'}`} />
              <span className="chat-status-label">{STATUS_LABEL[status]}</span>
            </div>
          </header>

          <MessageList items={items} me={me} />

          <div className="chat-typing" aria-live="polite">{typingLabel(typing)}</div>

          <div className="chat-input">
            <EmojiButton onPick={insertEmoji} />
            <input
              ref={msgRef}
              placeholder="Type your message..."
              aria-label="Message"
              maxLength={MAX_MESSAGE}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                if (e.target.value) sendTyping()
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
            />
            <button type="button" className="send-btn" onClick={submit} disabled={!connected} aria-label="Send message">
              <SendIcon size="1.25em" />
            </button>
          </div>
        </main>
      </div>
    </div>
  )
}

export default function Chat() {
  const { slug } = useParams()
  return <ChatRoom key={slug} slug={slug} />
}
