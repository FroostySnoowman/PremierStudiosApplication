import { apiRequest } from '@/lib/api/client'
import type { Post } from '@/lib/api/types'

export function getPostByShareToken(token: string) {
  return apiRequest<Post>(`/share/${encodeURIComponent(token)}`, { method: 'GET' })
}
