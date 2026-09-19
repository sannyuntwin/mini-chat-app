import { API_URL } from '../config.js'
import { getItem, TOKEN_KEY } from './storage.js'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

/**
 * JSON request to the server. Sends the saved login token unless `token` is given
 * (pass `token: null` for no auth). Throws ApiError with a message fit to show users.
 */
export async function api(path, { method = 'GET', body, token, signal } = {}) {
  const auth = token === undefined ? getItem(TOKEN_KEY) : token
  let res
  try {
    res = await fetch(API_URL + path, {
      method,
      signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0)
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    // empty or non-JSON body
  }
  if (!res.ok) {
    throw new ApiError(typeof data?.detail === 'string' ? data.detail : 'Something went wrong', res.status)
  }
  return data
}
