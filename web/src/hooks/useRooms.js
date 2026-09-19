import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api.js'

const REFRESH_MS = 15000

// Survives the chat view remounting on room changes, so the list doesn't flash empty
let cachedRooms = []

/** The room list with live online counts, refreshed while the tab is visible. */
export function useRooms(token) {
  const [rooms, setRooms] = useState(cachedRooms)

  const refresh = useCallback(
    () =>
      api('/rooms', { token })
        .then((list) => {
          cachedRooms = list
          setRooms(list)
        })
        .catch(() => {
          // keep showing the last list; auth problems surface through the socket
        }),
    [token],
  )

  useEffect(() => {
    refresh()
    const t = setInterval(() => !document.hidden && refresh(), REFRESH_MS)
    return () => clearInterval(t)
  }, [refresh])

  return { rooms, refresh }
}
