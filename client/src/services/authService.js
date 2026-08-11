const apiBaseUrl = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')

function buildAuthUrl(path) {
  return `${apiBaseUrl}${path}`
}

async function parseJsonResponse(response) {
  const rawBody = await response.text()

  if (!rawBody) {
    return null
  }

  try {
    return JSON.parse(rawBody)
  } catch {
    return null
  }
}

async function requestAuth(path, payload) {
  let response

  try {
    response = await fetch(buildAuthUrl(path), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new Error('Authentication service is unavailable right now.')
  }

  const data = await parseJsonResponse(response)

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(data?.message || 'Invalid email/username or password.')
    }

    throw new Error(data?.message || 'Authentication service is unavailable right now.')
  }

  return data
}

export async function loginUser(payload) {
  return requestAuth('/auth/login', payload)
}

export async function requestPasswordReset(payload) {
  return requestAuth('/auth/forgot-password', payload)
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