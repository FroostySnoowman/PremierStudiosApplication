import { apiRequest } from '@/lib/api/client'
import type { PublicUserProfile, User, UserPreferences } from '@/lib/api/types'

export interface UpdateProfileBody {
  bio?: string
  avatarUrl?: string | null
  preferences?: Partial<UserPreferences>
}

export function getProfileByUsername(username: string) {
  return apiRequest<PublicUserProfile>(`/users/${encodeURIComponent(username)}`, {
    method: 'GET',
  })
}

export function updateMe(body: UpdateProfileBody) {
  return apiRequest<User>('/users/me', { method: 'PATCH', json: body })
}
