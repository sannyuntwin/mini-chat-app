// Same as <title> in index.html: what the tab shows outside a chat room
export const APP_TITLE = 'MyanChat (Handsome) | မြန်ချက်'

export const WS_URL =
  import.meta.env.VITE_WS_URL || 'wss://mini-chat-app-xtcw.onrender.com/ws'

// HTTP base of the server (for message history); derived from the WebSocket URL by default
export const API_URL =
  import.meta.env.VITE_API_URL || WS_URL.replace(/^ws/, 'http').replace(/\/ws$/, '')
