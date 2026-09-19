import { useLayoutEffect, useRef, useState } from 'react'
import { dayKey, dayLabel, formatFull, formatTime } from '../lib/format.js'
import { linkify } from '../lib/linkify.jsx'
import Avatar from './Avatar.jsx'

const GROUP_WINDOW_MS = 5 * 60 * 1000
const NEAR_BOTTOM_PX = 80

function Bubble({ item, mine, grouped }) {
  const named = item.username != null
  return (
    <div className={`msg ${mine ? 'mine' : 'theirs'}${grouped ? ' grouped' : ''}`}>
      {!mine && named && (grouped ? <div className="avatar-spacer" /> : <Avatar name={item.username} />)}
      <div className="msg-body">
        {!mine && named && !grouped && (
          <div className="msg-user">
            {item.username}
            {item.guest && <span className="guest-tag">guest</span>}
          </div>
        )}
        <div className="msg-bubble">
          <span className="msg-text">{linkify(item.text)}</span>
          <time className="msg-time" dateTime={new Date(item.ts).toISOString()} title={formatFull(item.ts)}>
            {formatTime(item.ts)}
          </time>
        </div>
      </div>
    </div>
  )
}

export default function MessageList({ items, me }) {
  const listRef = useRef(null)
  const atBottom = useRef(true)
  const prevLength = useRef(0)
  const meRef = useRef(me)
  const [away, setAway] = useState(false) // scrolled up from the latest message
  const [unseen, setUnseen] = useState(0) // new messages that arrived while scrolled up

  useLayoutEffect(() => {
    meRef.current = me
  })

  const scrollToBottom = (behavior) => {
    const el = listRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior })
  }

  function onScroll() {
    const el = listRef.current
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX
    atBottom.current = near
    setAway(!near)
    if (near) setUnseen(0)
  }

  // Follow new items only if the user is already at the bottom (or sent the item);
  // otherwise leave the scroll position alone and show the "jump" button.
  useLayoutEffect(() => {
    const added = items.length - prevLength.current
    prevLength.current = items.length
    if (added <= 0) return

    const last = items[items.length - 1]
    const mine = last.type === 'message' && last.username === meRef.current
    if (atBottom.current || mine) {
      // Instant, not smooth: a smooth scroll fires scroll events while it is still
      // behind the (growing) bottom, which would wrongly look like the user scrolling away.
      scrollToBottom('auto')
    } else {
      setUnseen((n) => n + items.slice(-added).filter((i) => i.type === 'message').length)
    }
  }, [items])

  const rows = []
  let prev = null
  for (const item of items) {
    if (!prev || dayKey(prev.ts) !== dayKey(item.ts)) {
      rows.push(
        <div key={`day-${item.id}`} className="day-divider">
          <span>{dayLabel(item.ts)}</span>
        </div>,
      )
    }
    if (item.type === 'system') {
      rows.push(<div key={item.id} className="chat-system">{item.text}</div>)
    } else {
      const grouped =
        prev?.type === 'message' &&
        prev.username === item.username &&
        dayKey(prev.ts) === dayKey(item.ts) &&
        item.ts - prev.ts < GROUP_WINDOW_MS
      rows.push(<Bubble key={item.id} item={item} mine={item.username === me} grouped={grouped} />)
    }
    prev = item
  }

  return (
    <div className="chat-list-wrap">
      <div className="chat-list" ref={listRef} onScroll={onScroll} role="log" aria-live="polite">
        {items.length === 0 && (
          <div className="chat-empty">
            <div className="chat-empty-icon">💬</div>
            <div className="chat-empty-text">No messages yet. Start the conversation!</div>
          </div>
        )}
        {rows}
      </div>
      {away && (
        <button type="button" className="jump-btn" onClick={() => scrollToBottom('smooth')}>
          ↓ {unseen > 0 ? `${unseen} new message${unseen > 1 ? 's' : ''}` : 'Latest'}
        </button>
      )}
    </div>
  )
}
