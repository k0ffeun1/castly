import axios, { AxiosError } from 'axios'
import { useAuthStore } from '@/stores/authStore'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

// Attach JWT token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = useAuthStore.getState().token
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const originalRequest = error.config as any
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      try {
        const refreshToken = useAuthStore.getState().refreshToken
        if (refreshToken) {
          const { data } = await axios.post(`${API_URL}/api/v1/auth/refresh`, { refreshToken })
          useAuthStore.getState().setToken(data.data.token)
          originalRequest.headers.Authorization = `Bearer ${data.data.token}`
          return api(originalRequest)
        }
      } catch {
        useAuthStore.getState().logout()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

// ── API helpers ───────────────────────────────────────────────

export const authApi = {
  register: (data: { username: string; email: string; password: string; displayName: string }) =>
    api.post('/auth/register', data),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  logout: () => api.delete('/auth/logout'),
  me: () => api.get('/auth/me'),
}

export const catchApi = {
  create: (data: object) => api.post('/catches', data),
  get: (id: string) => api.get(`/catches/${id}`),
  update: (id: string, data: object) => api.patch(`/catches/${id}`, data),
  delete: (id: string) => api.delete(`/catches/${id}`),
  react: (id: string, type: string) => api.post(`/catches/${id}/reactions`, { type }),
  comments: (id: string, page = 1) => api.get(`/catches/${id}/comments?page=${page}`),
  addComment: (id: string, text: string) => api.post(`/catches/${id}/comments`, { text }),
}

export const sessionApi = {
  start: (data: object) => api.post('/sessions', data),
  update: (id: string, data: object) => api.patch(`/sessions/${id}`, data),
  get: (id: string) => api.get(`/sessions/${id}`),
  list: (params?: object) => api.get('/sessions', { params }),
}

export const spotApi = {
  list: (params?: object) => api.get('/spots', { params }),
  nearby: (lat: number, lng: number, radius = 25) =>
    api.get('/spots/nearby', { params: { lat, lng, radius } }),
  get: (id: string) => api.get(`/spots/${id}`),
  create: (data: object) => api.post('/spots', data),
  forecast: (id: string, date?: string) =>
    api.get(`/spots/${id}/forecast`, { params: { date } }),
  catches: (id: string, page = 1) => api.get(`/spots/${id}/catches?page=${page}`),
  verify: (id: string, rating: number, notes?: string) =>
    api.post(`/spots/${id}/verify`, { rating, notes }),
}

export const feedApi = {
  home: (page = 1) => api.get(`/feed/home?page=${page}`),
  explore: (params?: object) => api.get('/feed/explore', { params }),
  nearby: (lat: number, lng: number, radius = 25) =>
    api.get('/feed/nearby', { params: { lat, lng, radius } }),
}

export const tournamentApi = {
  list: (params?: object) => api.get('/tournaments', { params }),
  get: (id: string) => api.get(`/tournaments/${id}`),
  create: (data: object) => api.post('/tournaments', data),
  register: (id: string) => api.post(`/tournaments/${id}/register`),
  leaderboard: (id: string, page = 1) => api.get(`/tournaments/${id}/leaderboard?page=${page}`),
  submit: (id: string, catchId: string) => api.post(`/tournaments/${id}/submit`, { catchId }),
}

export const clubApi = {
  list: (params?: object) => api.get('/clubs', { params }),
  get: (id: string) => api.get(`/clubs/${id}`),
  create: (data: object) => api.post('/clubs', data),
  join: (id: string, inviteCode?: string) => api.post(`/clubs/${id}/join`, { inviteCode }),
  members: (id: string) => api.get(`/clubs/${id}/members`),
  feed: (id: string, page = 1) => api.get(`/clubs/${id}/feed?page=${page}`),
  spots: (id: string) => api.get(`/clubs/${id}/spots`),
}

export const aiApi = {
  identifyFish: (imageUrl: string) => api.post('/ai/identify-fish', { imageUrl }),
  identifyFishBase64: (imageBase64: string) => api.post('/ai/identify-fish', { imageBase64 }),
  forecast: (lat: number, lng: number, date?: string, spotId?: string) =>
    api.get('/ai/forecast', { params: { lat, lng, date, spotId } }),
  assistant: (messages: object[], context?: object) =>
    api.post('/ai/assistant', { messages, context }),
  recommendSpots: (lat: number, lng: number, options?: object) =>
    api.get('/ai/recommend-spots', { params: { lat, lng, ...options } }),
  recommendGear: (params: object) => api.get('/ai/recommend-gear', { params }),
}

export const userApi = {
  get: (username: string) => api.get(`/users/${username}`),
  update: (data: object) => api.patch('/users/me', data),
  catches: (username: string, params?: object) => api.get(`/users/${username}/catches`, { params }),
  stats: (username: string) => api.get(`/users/${username}/stats`),
  follow: (username: string) => api.post(`/users/${username}/follow`),
  unfollow: (username: string) => api.delete(`/users/${username}/follow`),
  search: (q: string) => api.get('/users/search', { params: { q } }),
}

export const marketplaceApi = {
  list: (params?: object) => api.get('/marketplace/listings', { params }),
  get: (id: string) => api.get(`/marketplace/listings/${id}`),
  create: (data: object) => api.post('/marketplace/listings', data),
  update: (id: string, data: object) => api.patch(`/marketplace/listings/${id}`, data),
  delete: (id: string) => api.delete(`/marketplace/listings/${id}`),
  guides: (params?: object) => api.get('/marketplace/guides', { params }),
}

export const notificationApi = {
  list: (params?: object) => api.get('/notifications', { params }),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
}

export const uploadApi = {
  presign: (filename: string, contentType: string, folder?: string) =>
    api.post('/upload/presign', { filename, contentType, folder }),
  presignMultiple: (files: { filename: string; contentType: string }[], folder?: string) =>
    api.post('/upload/presign-multiple', { files, folder }),
}
