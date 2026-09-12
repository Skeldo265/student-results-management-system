import { http } from '../api/http'

export async function loginUser(payload) {
  try {
    const response = await http.post('/auth/login', payload)
    return response.data
  } catch (error) {
    const status = error.response?.status
    const message = error.response?.data?.message

    if (status === 401) {
      throw new Error(message || 'Invalid email/username or password.')
    }

    throw new Error(message || 'Authentication service is unavailable right now.')
  }
}

export async function registerUser(payload) {
  try {
    const response = await http.post('/auth/register', payload)
    return response.data
  } catch (error) {
    const message = error.response?.data?.message

    throw new Error(message || 'Unable to create account right now.')
  }
}

export async function requestPasswordReset(payload) {
  try {
    const response = await http.post('/auth/forgot-password', payload)
    return response.data
  } catch (error) {
    const message = error.response?.data?.message

    throw new Error(message || 'Unable to process password reset request.')
  }
}

export function getDashboardPathForRole(role) {
  switch (role) {
    case 'teacher':
      return '/teacher/dashboard'
    case 'student':
      return '/student/dashboard'
    case 'parent':
      return '/parent/dashboard'
    case 'admin':
    default:
      return '/admin/dashboard'
  }
}

export async function registerParent(payload) {
  try {
    const response = await http.post('/auth/register/parent', payload)
    return response.data
  } catch (error) {
    const message = error.response?.data?.message
    throw new Error(message || 'Unable to create parent portal account right now.')
  }
}