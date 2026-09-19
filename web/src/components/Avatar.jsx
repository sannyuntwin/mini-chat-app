import { hueFor } from '../lib/format.js'
import './Avatar.css'

export default function Avatar({ name, size = 36 }) {
  const initial = ([...name][0] || '?').toUpperCase()
  return (
    <div
      className="avatar"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.42, background: `hsl(${hueFor(name)} 60% 48%)` }}
    >
      {initial}
    </div>
  )
}
