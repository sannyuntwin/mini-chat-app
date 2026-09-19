import { useCallback, useEffect, useRef, useState } from 'react'
import { APP_TITLE } from '../config.js'
import { getItem, setItem } from '../lib/storage.js'

const MUTED_KEY = 'chatMuted'

// Short sine "ping"; the AudioContext is created lazily (browsers require a user gesture)
function ping(ctx) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const t = ctx.currentTime
  osc.type = 'sine'
  osc.frequency.value = 880
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.15, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + 0.25)
}

/**
 * Owns the tab title while in a chat room: `pageTitle`, prefixed with the unread count when
 * messages arrive with the tab in the background, which also plays a sound (unless muted).
 */
export function useNotifier(pageTitle) {
  const [muted, setMuted] = useState(() => getItem(MUTED_KEY) === '1')
  const [unread, setUnread] = useState(0)
  const mutedRef = useRef(muted)
  const ctxRef = useRef(null)

  useEffect(() => {
    mutedRef.current = muted
    setItem(MUTED_KEY, muted ? '1' : '0')
  }, [muted])

  useEffect(() => {
    document.title = unread > 0 ? `(${unread}) ${pageTitle}` : pageTitle
  }, [pageTitle, unread])

  useEffect(() => {
    const reset = () => {
      if (!document.hidden) setUnread(0)
    }
    document.addEventListener('visibilitychange', reset)
    window.addEventListener('focus', reset)
    return () => {
      document.removeEventListener('visibilitychange', reset)
      window.removeEventListener('focus', reset)
      document.title = APP_TITLE
    }
  }, [])

  // Call from a user gesture so audio is allowed to start later
  const prime = useCallback(() => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return
      ctxRef.current ??= new Ctx()
      if (ctxRef.current.state === 'suspended') ctxRef.current.resume()
    } catch {
      // audio is a nicety, not a requirement
    }
  }, [])

  const notify = useCallback(() => {
    if (!document.hidden) return
    setUnread((n) => n + 1)
    if (mutedRef.current || !ctxRef.current) return
    try {
      ping(ctxRef.current)
    } catch {
      // ignore
    }
  }, [])

  const toggleMuted = useCallback(() => {
    prime()
    setMuted((m) => !m)
  }, [prime])

  return { muted, toggleMuted, notify, prime }
}
