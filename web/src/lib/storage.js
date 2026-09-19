// localStorage can throw (private mode, blocked site data) - never let that break the UI
export function getItem(key, fallback = '') {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

export function setItem(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // ignore
  }
}

export function removeItem(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

export const TOKEN_KEY = 'chatToken'
