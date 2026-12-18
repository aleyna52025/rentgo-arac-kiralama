import { api, unwrap } from './client'
import { cleanParams } from '../utils/format'

export const registerOwner = (payload) => unwrap(api.post('/auth/register-owner', payload))
export const getCommission = () => unwrap(api.get('/owner/commission'))

export const getOwnerSummary = () => unwrap(api.get('/owner/summary'))
export const listMyApplications = (params = {}) => unwrap(api.get('/owner/applications', { params: cleanParams(params) }))
export const withdrawApplication = (id) => unwrap(api.post(`/owner/applications/${id}/withdraw`))
export const listOwnerRentals = (params = {}) => unwrap(api.get('/owner/rentals', { params: cleanParams(params) }))

export function createApplication(values) {
  const body = new FormData()
  Object.entries(values).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') body.append(k, v)
  })
  return unwrap(api.post('/owner/applications', body))
}
