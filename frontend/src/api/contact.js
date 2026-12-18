import { api, unwrap } from './client'

export const sendContactMessage = (payload) => unwrap(api.post('/contact', payload))
