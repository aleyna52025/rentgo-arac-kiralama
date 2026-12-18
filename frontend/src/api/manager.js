import { api, unwrap } from './client'
import { cleanParams } from '../utils/format'
import { toPhotoForm } from './photoForm'

export const getManagerDashboard = () => unwrap(api.get('/manager/dashboard'))

export const listManagerReservations = (params = {}) =>
  unwrap(api.get('/manager/reservations', { params: cleanParams(params) }))
export const approveBranchReservation = (id) => unwrap(api.post(`/manager/reservations/${id}/approve`))
export const rejectBranchReservation = (id, reason = '') =>
  unwrap(api.post(`/manager/reservations/${id}/reject`, { reason }))
export const deliverBranchReservation = (id, photos) =>
  unwrap(api.post(`/manager/reservations/${id}/deliver`, toPhotoForm({}, photos)))
export const returnBranchReservation = (id, { photos, ...payload }) =>
  unwrap(api.post(`/manager/reservations/${id}/return`, toPhotoForm(payload, photos)))

export const listManagerMessages = (params = {}) => unwrap(api.get('/manager/messages', { params: cleanParams(params) }))
export const replyManagerMessage = (id, reply) => unwrap(api.post(`/manager/messages/${id}/reply`, { reply }))

export const listVehicleApplications = (params = {}) =>
  unwrap(api.get('/manager/vehicle-applications', { params: cleanParams(params) }))
export const approveVehicleApplication = (id, note = '') =>
  unwrap(api.post(`/manager/vehicle-applications/${id}/approve`, { note }))
export const rejectVehicleApplication = (id, reason) =>
  unwrap(api.post(`/manager/vehicle-applications/${id}/reject`, { reason }))
