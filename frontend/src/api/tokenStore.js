import { STORAGE_KEYS } from '../utils/constants'

let accessToken = null
let memoryRefresh = null

const storage = () => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

export const tokenStore = {
  getAccess: () => accessToken,
  setAccess: (token) => {
    accessToken = token || null
  },
  getRefresh: () => {
    try {
      return storage()?.getItem(STORAGE_KEYS.REFRESH_TOKEN) ?? memoryRefresh
    } catch {
      return memoryRefresh
    }
  },
  setRefresh: (token) => {
    memoryRefresh = token || null
    try {
      if (token) storage()?.setItem(STORAGE_KEYS.REFRESH_TOKEN, token)
      else storage()?.removeItem(STORAGE_KEYS.REFRESH_TOKEN)
    } catch {
    }
  },
  setTokens: ({ access, refresh }) => {
    if (access) tokenStore.setAccess(access)
    if (refresh) tokenStore.setRefresh(refresh)
  },
  clear: () => {
    tokenStore.setAccess(null)
    tokenStore.setRefresh(null)
  },
}
