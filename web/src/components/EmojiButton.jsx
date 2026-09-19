import { useCallback, useRef, useState } from 'react'
import { useDismiss } from '../hooks/useDismiss.js'

const EMOJIS = [
  '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉',
  '😍', '🥰', '😘', '😋', '😎', '🤩', '🥳', '😏', '🤔', '🤨', '😐', '😴',
  '😢', '😭', '😤', '😡', '🥺', '😱', '🤯', '🤗', '🙄', '😬', '🤫', '🤭',
  '👍', '👎', '👏', '🙌', '🙏', '💪', '👋', '🤝', '✌️', '🤞', '👌', '🫶',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔', '🔥', '✨', '🎉', '💯',
  '☕', '🍕', '🍔', '🍺', '🎂', '🎵', '🚀', '🌈', '⭐', '👀', '✅', '❌',
]

export default function EmojiButton({ onPick }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  return (
    <div className="popover-wrap" ref={ref}>
      <button
        type="button"
        className="icon-btn emoji-toggle"
        aria-label="Insert emoji"
        aria-expanded={open}
        title="Emoji"
        onClick={() => setOpen((o) => !o)}
      >
        😊
      </button>
      {open && (
        <div className="popover emoji-popover" role="dialog" aria-label="Emoji picker">
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" className="emoji-item" onClick={() => onPick(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
