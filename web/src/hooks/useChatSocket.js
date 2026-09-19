import { useCallback, useEffect, useRef, useState } from 'react'
import { WS_URL } from '../config.js'
import { api } from '../lib/api.js'

const RECONNECT_DELAY_MS = 3000
const HISTORY_LIMIT = 50
const TYPING_TTL_MS = 3000
const TYPING_SEND_INTERVAL_MS = 2000

// Close codes the server uses (see server/app/main.py)
const CLOSE_UNAUTHORIZED = 4401
const CLOSE_NO_SUCH_ROOM = 4404

function parseFrame(raw) {
  try {
    const data = JSON.parse(raw)
    if (data && typeof data === 'object' && typeof data.type === 'string') return data
  } catch {
    // not JSON
  }
  return null
}

const toMessage = (d) => ({
  type: 'message',
  mid: d.id,
  username: d.username,
  guest: Boolean(d.guest),
  text: d.content,
  ts: Date.parse(d.ts),
})

/**
 * Live state of one chat room: messages (with history), who is online, who is typing.
 * Mount it with `key={slug}` so switching rooms starts from a clean slate.
 * The server knows who we are from `token`, so nothing is sent to identify ourselves.
 *
 * `onLiveMessage(item)` fires for messages arriving in real time (not history).
 * `onAuthError()` / `onMissingRoom()` fire when the server rejects the token / the room.
 */
export function useChatSocket({ slug, token, onLiveMessage, onAuthError, onMissingRoom }) {
  const [status, setStatus] = useState('connecting') // connecting | connected | disconnected
  const [items, setItems] = useState([])
  const [presence, setPresence] = useState([])
  const [typing, setTyping] = useState([])

  const wsRef = useRef(null)
  const lastTypingSent = useRef(0)
  const callbacks = useRef({})
  const seenMids = useRef(new Set())
  const lastMid = useRef(null)
  const keyCounter = useRef(0)

  useEffect(() => {
    callbacks.current = { onLiveMessage, onAuthError, onMissingRoom }
  })

  useEffect(() => {
    let cancelled = false
    let retryTimer
    let opened = false
    const abort = new AbortController()
    const typingTimers = new Map()

    function addItems(newItems, { prepend = false } = {}) {
      const fresh = []
      for (const item of newItems) {
        if (item.type === 'message') {
          if (seenMids.current.has(item.mid)) continue
          seenMids.current.add(item.mid)
          lastMid.current = Math.max(lastMid.current ?? 0, item.mid)
        }
        fresh.push({ ...item, id: item.type === 'message' ? `m${item.mid}` : `s${keyCounter.current++}` })
      }
      if (fresh.length === 0) return
      setItems((prev) => (prepend ? [...fresh, ...prev] : [...prev, ...fresh]))
    }

    const system = (text) => addItems([{ type: 'system', text, ts: Date.now() }])

    async function loadHistory() {
      const after = lastMid.current
      const query = `room=${encodeURIComponent(slug)}&limit=${HISTORY_LIMIT}` + (after != null ? `&after_id=${after}` : '')
      try {
        const rows = await api(`/messages?${query}`, { token, signal: abort.signal })
        if (!cancelled) addItems(rows.map(toMessage), { prepend: after == null })
      } catch (err) {
        if (cancelled || err.name === 'AbortError') return
        if (err.status === 401) callbacks.current.onAuthError?.()
        else if (err.status === 404) callbacks.current.onMissingRoom?.()
        // otherwise the server is unreachable - the socket reconnect loop keeps trying
      }
    }

    function clearTyping(name) {
      clearTimeout(typingTimers.get(name))
      typingTimers.delete(name)
      setTyping((prev) => prev.filter((n) => n !== name))
    }

    function showTyping(name) {
      clearTimeout(typingTimers.get(name))
      typingTimers.set(name, setTimeout(() => clearTyping(name), TYPING_TTL_MS))
      setTyping((prev) => (prev.includes(name) ? prev : [...prev, name]))
    }

    function handleFrame(data) {
      switch (data.type) {
        case 'message': {
          const item = toMessage(data)
          clearTyping(item.username)
          addItems([item])
          callbacks.current.onLiveMessage?.(item)
          break
        }
        case 'system':
        case 'error':
          system(data.text)
          break
        case 'presence':
          setPresence(Array.isArray(data.users) ? data.users : []) // [{ name, guest }]
          break
        case 'typing':
          if (data.username) showTyping(data.username)
          break
      }
    }

    function connect() {
      const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token)}&room=${encodeURIComponent(slug)}`)
      wsRef.current = ws

      ws.onopen = () => {
        setStatus('connected')
        system('Connected to chat server')
        // after a reconnect, catch up on what we missed
        if (opened) loadHistory()
        opened = true
      }
      ws.onmessage = (e) => {
        const frame = parseFrame(e.data)
        if (frame) handleFrame(frame)
      }
      ws.onerror = () => {
        if (!cancelled) system('Connection error. Retrying...')
      }
      ws.onclose = (e) => {
        if (cancelled) return
        setStatus('disconnected')
        setPresence([])
        setTyping([])
        typingTimers.forEach(clearTimeout)
        typingTimers.clear()
        if (e.code === CLOSE_UNAUTHORIZED) return callbacks.current.onAuthError?.()
        if (e.code === CLOSE_NO_SUCH_ROOM) return callbacks.current.onMissingRoom?.()
        system('Disconnected from server. Attempting to reconnect...')
        retryTimer = setTimeout(connect, RECONNECT_DELAY_MS)
      }
    }

    loadHistory()
    connect()

    return () => {
      cancelled = true
      clearTimeout(retryTimer)
      typingTimers.forEach(clearTimeout)
      abort.abort()
      wsRef.current?.close()
    }
  }, [slug, token])

  const sendEvent = useCallback((event) => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return false
    ws.send(JSON.stringify(event))
    return true
  }, [])

  const sendMessage = useCallback((content) => sendEvent({ type: 'message', content }), [sendEvent])

  const sendTyping = useCallback(() => {
    const now = Date.now()
    if (now - lastTypingSent.current < TYPING_SEND_INTERVAL_MS) return
    if (sendEvent({ type: 'typing' })) lastTypingSent.current = now
  }, [sendEvent])

  return { status, items, presence, typing, sendMessage, sendTyping }
}
