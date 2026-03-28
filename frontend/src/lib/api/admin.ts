import { apiRequest } from '@/lib/api/client'
import type { ActivityLogEntry, AppSettings, Post, PostVisibility, User } from '@/lib/api/types'

export interface AdminPostPatch {
  title?: string
  contentHtml?: string
  tags?: string[]
  coverImageUrl?: string | null
  visibility?: PostVisibility
}

export function listAdminPosts(params?: { visibility?: PostVisibility | 'all' }) {
  const q =
    params?.visibility && params.visibility !== 'all'
      ? `?visibility=${params.visibility}`
      : ''
  return apiRequest<Post[]>(`/admin/posts${q}`, { method: 'GET' })
}

export function patchAdminPost(id: string, body: AdminPostPatch) {
  return apiRequest<Post>(`/admin/posts/${id}`, { method: 'PATCH', json: body })
}

export function promoteUser(userId: string) {
  return apiRequest<User>(`/admin/users/${encodeURIComponent(userId)}/promote`, {
    method: 'POST',
  })
}

export function listActivity() {
  return apiRequest<ActivityLogEntry[]>('/admin/activity', { method: 'GET' })
}

export function getAdminSettings() {
  return apiRequest<AppSettings>('/admin/settings', { method: 'GET' })
}

export function patchAdminSettings(body: Partial<AppSettings>) {
  return apiRequest<AppSettings>('/admin/settings', { method: 'PATCH', json: body })
}
