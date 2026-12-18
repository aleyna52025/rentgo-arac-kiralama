import { api, unwrap } from './client'
import { cleanParams } from '../utils/format'

export const listVehicles = (params = {}) => unwrap(api.get('/vehicles', { params: cleanParams(params) }))
export const getVehicle = (id) => unwrap(api.get(`/vehicles/${id}`))
export const listAvailableVehicles = (params) => unwrap(api.get('/vehicles/available', { params: cleanParams(params) }))
export const listCategories = () => unwrap(api.get('/categories'))
export const listBranches = (params = {}) => unwrap(api.get('/branches', { params: cleanParams(params) }))
export const listExtraServices = () => unwrap(api.get('/extra-services'))
export const listVehicleReviews = (vehicleId, params = {}) =>
  unwrap(api.get(`/vehicles/${vehicleId}/reviews`, { params: cleanParams(params) }))
export const createReview = (vehicleId, payload) => unwrap(api.post(`/vehicles/${vehicleId}/reviews`, payload))
