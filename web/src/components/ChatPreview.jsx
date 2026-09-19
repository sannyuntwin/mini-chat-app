import { hueFor } from '../lib/format.js'
import { SendIcon, SmileIcon } from './Icons.jsx'

function PreviewAvatar({ name }) {
  return (
    <div className="pv-av" style={{ background: `hsl(${hueFor(name)} 60% 48%)` }}>
      {name[0]}
    </div>
  )
}

// A static, decorative miniature of the chat screen for the home page.
// Sized entirely in `em`, so the parent scales it by setting font-size.
export default function ChatPreview() {
  return (
    <div className="pv" aria-hidden="true">
      <div className="pv-head">
        <span>
          MyanChat <small className="pv-sub">(Handsome)</small>
        </span>
        <span className="pv-pill"><span className="pv-dot" /> 3 online</span>
      </div>

      <div className="pv-body">
        <div className="pv-day">Today</div>

        <div className="pv-msg">
          <PreviewAvatar name="Alice" />
          <div>
            <div className="pv-name">Alice</div>
            <div className="pv-bubble">
              Hey! How are you doing?
              <time className="pv-time">10:20 AM</time>
            </div>
          </div>
        </div>

        <div className="pv-msg mine">
          <div className="pv-bubble">
            I&apos;m good! Just working on some stuff. 😊
            <time className="pv-time">10:21 AM</time>
          </div>
        </div>

        <div className="pv-msg">
          <PreviewAvatar name="Alice" />
          <div className="pv-bubble">
            That sounds great! Let&apos;s catch up later.
            <time className="pv-time">10:22 AM</time>
          </div>
        </div>
      </div>

      <div className="pv-typing">Sam is typing…</div>

      <div className="pv-input">
        <span className="pv-emoji"><SmileIcon size="1.5em" /></span>
        <span className="pv-field">Type a message...</span>
        <span className="pv-send"><SendIcon /></span>
      </div>
    </div>
  )
}
