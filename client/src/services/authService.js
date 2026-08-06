import { http } from '../api/http'

export async function loginUser(payload) {
  const { data } = await http.post('/auth/login', payload)
  return data
}

export async function requestPasswordReset(payload) {
  const { data } = await http.post('/auth/forgot-password', payload)
  return data
}

export async function resetPassword(payload) {
  const { data } = await http.post('/auth/reset-password', payload)
  return data
}

export async function changePassword(payload) {
  const { data } = await http.post('/auth/change-password', payload)
  return data
}