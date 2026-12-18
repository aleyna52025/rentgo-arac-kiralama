import toast from 'react-hot-toast'
import { tx } from '../i18n'

const NETWORK_MESSAGE = tx('Sunucuya ulaşılamıyor. İnternet bağlantınızı kontrol edip tekrar deneyin.')

export function parseApiError(error) {
  const response = error?.response
  if (!response) {
    return { status: 0, code: 'network_error', message: error?.message && !error.isAxiosError ? error.message : NETWORK_MESSAGE, fieldErrors: {}, isNetwork: true }
  }
  const data = response.data
  const isJson = data && typeof data === 'object' && !Array.isArray(data)
  const fieldErrors = {}
  if (isJson && data.errors && typeof data.errors === 'object') {
    for (const [field, messages] of Object.entries(data.errors)) {
      fieldErrors[field] = (Array.isArray(messages) ? messages : [messages]).map(String)
    }
  }
  let message = isJson && data.detail ? String(data.detail) : ''
  if (!message) {
    message = response.status >= 500 ? tx('Sunucuda beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.') : tx('İşlem tamamlanamadı.')
  }
  return {
    status: response.status,
    code: (isJson && data.code) || 'error',
    message,
    fieldErrors,
    isNetwork: false,
  }
}

export const generalMessages = (parsed) => parsed.fieldErrors.non_field_errors ?? []

export function handleApiError(error, { setError, fields, silent = false } = {}) {
  const parsed = parseApiError(error)
  const leftovers = []
  let appliedToFields = 0

  for (const [field, messages] of Object.entries(parsed.fieldErrors)) {
    const known = setError && field !== 'non_field_errors' && (!fields || fields.includes(field))
    if (known) {
      setError(field, { type: 'server', message: messages[0] })
      appliedToFields += 1
    } else {
      leftovers.push(...messages)
    }
  }

  if (!silent) {
    if (leftovers.length) {
      leftovers.forEach((m) => toast.error(m))
    } else if (!appliedToFields) {
      toast.error(parsed.message)
    }
  }
  return { ...parsed, appliedToFields, leftovers }
}

export const errorMessage = (error) => parseApiError(error).message

export function firstErrorMessage(error) {
  const parsed = parseApiError(error)
  const general = parsed.fieldErrors.non_field_errors?.[0]
  if (general) return general
  const first = Object.values(parsed.fieldErrors)[0]?.[0]
  return first ?? parsed.message
}
