import { apiRequest } from '@/lib/api/client'
import type { AuthResponse, User } from '@/lib/api/types'

export interface RegisterBody {
  username: string
  email: string
  password: string
}

export interface LoginBody {
  email: string
  password: string
  rememberMe?: boolean
}

export function register(body: RegisterBody) {
  return apiRequest<AuthResponse>('/auth/register', { method: 'POST', json: body })
}

export function login(body: LoginBody) {
  return apiRequest<AuthResponse>('/auth/login', { method: 'POST', json: body })
}

export function forgotPassword(body: { email: string }) {
  return apiRequest<{ ok: true }>('/auth/forgot-password', { method: 'POST', json: body })
}

export function resetPassword(body: { token: string; password: string }) {
  return apiRequest<{ ok: true }>('/auth/reset-password', { method: 'POST', json: body })
}

export function me() {
  return apiRequest<User>('/auth/me', { method: 'GET' })
}
