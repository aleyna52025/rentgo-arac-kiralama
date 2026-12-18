import { api, unwrap } from './client'

export const login = (email, password) => unwrap(api.post('/auth/login', { email, password }))
export const register = (payload) => unwrap(api.post('/auth/register', payload))
export const verifyLogin = (challenge, code) => unwrap(api.post('/auth/login/verify', { challenge, code }))
export const resendLoginCode = (challenge) => unwrap(api.post('/auth/login/resend', { challenge }))
export const verifyEmail = (email, code) => unwrap(api.post('/auth/verify-email', { email, code }))
export const resendVerification = (email) => unwrap(api.post('/auth/resend-verification', { email }))
export const requestPasswordReset = (email) => unwrap(api.post('/auth/password-reset', { email }))
export const resetPassword = (payload) => unwrap(api.post('/auth/password-reset/confirm', payload))
export const logout = (refresh) => api.post('/auth/logout', { refresh })
export const getMe = () => unwrap(api.get('/auth/me'))
export const updateMe = (payload) => unwrap(api.patch('/auth/me', payload))
export const changePassword = (payload) => unwrap(api.post('/auth/change-password', payload))
