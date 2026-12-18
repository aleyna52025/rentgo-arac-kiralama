import { api, unwrap } from './client'
import { cleanParams } from '../utils/format'

export const listMyMessages = (params = {}) => unwrap(api.get('/messages', { params: cleanParams(params) }))
export const sendMessage = (payload) => unwrap(api.post('/messages', payload))

export const createReview = (vehicleId, payload) => unwrap(api.post(`/vehicles/${vehicleId}/reviews`, payload))
