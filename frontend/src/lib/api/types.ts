export type UserRole = 'user' | 'admin'

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system'
  emailNotifications: boolean
}

export interface User {
  id: string
  username: string
  email: string
  role: UserRole
  bio: string
  avatarUrl: string | null
  preferences: UserPreferences
}

export type PostVisibility = 'public' | 'private'

export interface Post {
  id: string
  authorId: string
  title: string
  contentHtml: string
  tags: string[]
  coverImageUrl: string | null
  visibility: PostVisibility
  adminMadePrivate: boolean
  createdAt: string
  updatedAt: string
}

export interface ActivityLogEntry {
  id: string
  userId: string | null
  username: string | null
  action: string
  ip: string
  createdAt: string
  metadata?: Record<string, unknown>
}

export interface ShareLinkResponse {
  token: string
  expiresAt: string
  url: string
}

export interface AppSettings {
  maxPostsPerUser: number
}

export interface AuthResponse {
  token: string
  user: User
}

export interface PublicUserProfile {
  user: Pick<User, 'id' | 'username' | 'bio' | 'avatarUrl'>
  posts: Post[]
}
