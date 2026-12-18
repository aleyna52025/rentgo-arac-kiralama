import { api, unwrap } from './client'
import { cleanParams } from '../utils/format'

export const getDashboard = () => unwrap(api.get('/admin/dashboard'))

export const listAllReservations = (params = {}) =>
  unwrap(api.get('/admin/reservations', { params: cleanParams(params) }))

export const listUsers = (params = {}) => unwrap(api.get('/admin/users', { params: cleanParams(params) }))
export const updateUser = (id, payload) => unwrap(api.patch(`/admin/users/${id}`, payload))

export const listAllReviews = (params = {}) => unwrap(api.get('/admin/reviews', { params: cleanParams(params) }))
export const deleteReview = (id) => api.delete(`/reviews/${id}`)
export const listContactMessages = (params = {}) =>
  unwrap(api.get('/admin/contact-messages', { params: cleanParams(params) }))
export const deleteContactMessage = (id) => api.delete(`/admin/contact-messages/${id}`)
export const replyContactMessage = (id, reply) => unwrap(api.post(`/admin/contact-messages/${id}/reply`, { reply }))

function crud(path) {
  return {
    list: (params = {}) => unwrap(api.get(path, { params: cleanParams(params) })),
    get: (id) => unwrap(api.get(`${path}/${id}`)),
    create: (payload) => unwrap(api.post(path, payload)),
    update: (id, payload) => unwrap(api.patch(`${path}/${id}`, payload)),
    remove: (id) => api.delete(`${path}/${id}`),
  }
}

export const categoriesApi = crud('/categories')
export const branchesApi = crud('/branches')
export const extraServicesApi = crud('/extra-services')
export const couponsApi = crud('/coupons')

export function saveVehicle(id, values) {
  const hasFile = values.image instanceof File
  let body = values
  if (hasFile) {
    body = new FormData()
    Object.entries(values).forEach(([k, v]) => {
      if (v !== undefined && v !== null) body.append(k, v)
    })
  } else {
    const { image: _image, ...rest } = values
    body = rest
  }
  return unwrap(id ? api.patch(`/vehicles/${id}`, body) : api.post('/vehicles', body))
}
export const deleteVehicle = (id) => api.delete(`/vehicles/${id}`)
