import axios from 'axios'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  withCredentials: true,
})

http.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('srms-token') ?? window.sessionStorage.getItem('srms-token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})