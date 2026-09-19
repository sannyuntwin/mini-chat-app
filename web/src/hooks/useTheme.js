import { useCallback, useEffect, useState } from 'react'
import { getItem, setItem } from '../lib/storage.js'

const KEY = 'chatTheme'

function initialTheme() {
  const saved = getItem(KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState(initialTheme)

  useEffect(() => {
    setItem(KEY, theme)
    // the page background sits outside the chat card, so it follows the theme too
    document.body.dataset.chatTheme = theme
    return () => {
      delete document.body.dataset.chatTheme
    }
  }, [theme])

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  return { theme, toggle }
}
