import type {
  ActivityLogEntry,
  AppSettings,
  Post,
  User,
  UserPreferences,
} from '@/lib/api/types'

export interface ShareRecord {
  postId: string
  expiresAt: string
}

function prefs(p: Partial<UserPreferences> = {}): UserPreferences {
  return {
    theme: p.theme ?? 'system',
    emailNotifications: p.emailNotifications ?? true,
  }
}

let userSeq = 3
let postSeq = 4
let logSeq = 5
let resetSeq = 1

export const db = {
  users: [] as User[],
  passwords: new Map<string, string>(),
  posts: [] as Post[],
  activity: [] as ActivityLogEntry[],
  settings: { maxPostsPerUser: 50 } as AppSettings,
  resetTokens: new Map<string, { userId: string; expiresAt: string }>(),
  shares: new Map<string, ShareRecord>(),
}

function seed() {
  db.users = [
    {
      id: 'u-admin',
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
      bio: 'Site administrator',
      avatarUrl: null,
      preferences: prefs({ theme: 'dark' }),
    },
    {
      id: 'u-1',
      username: 'jane',
      email: 'jane@example.com',
      role: 'user',
      bio: 'Writer',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=jane',
      preferences: prefs(),
    },
    {
      id: 'u-2',
      username: 'alex',
      email: 'alex@example.com',
      role: 'user',
      bio: 'Photographer',
      avatarUrl: null,
      preferences: prefs({ emailNotifications: false }),
    },
  ]
  db.passwords.set('admin@example.com', 'password123')
  db.passwords.set('jane@example.com', 'password123')
  db.passwords.set('alex@example.com', 'password123')

  const now = new Date().toISOString()
  db.posts = [
    {
      id: 'p-1',
      authorId: 'u-1',
      title: 'Welcome to the blog',
      contentHtml: '<p>Public <strong>announcement</strong> with <em>HTML</em>.</p>',
      tags: ['news', 'meta'],
      coverImageUrl: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800',
      visibility: 'public',
      adminMadePrivate: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-2',
      authorId: 'u-1',
      title: 'Draft thoughts',
      contentHtml: '<p>Only visible to author when private.</p>',
      tags: ['draft'],
      coverImageUrl: null,
      visibility: 'private',
      adminMadePrivate: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-3',
      authorId: 'u-2',
      title: 'Alex public gallery',
      contentHtml: '<p>Check these <a href="#">links</a>.</p>',
      tags: ['photo'],
      coverImageUrl: null,
      visibility: 'public',
      adminMadePrivate: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-4',
      authorId: 'u-2',
      title: 'Moderated post',
      contentHtml: '<p>This was made private by an admin.</p>',
      tags: ['mod'],
      coverImageUrl: null,
      visibility: 'private',
      adminMadePrivate: true,
      createdAt: now,
      updatedAt: now,
    },
  ]

  db.activity = [
    {
      id: 'log-1',
      userId: 'u-admin',
      username: 'admin',
      action: 'login',
      ip: '203.0.113.10',
      createdAt: now,
    },
    {
      id: 'log-2',
      userId: 'u-1',
      username: 'jane',
      action: 'post.create',
      ip: '198.51.100.2',
      createdAt: now,
      metadata: { postId: 'p-1' },
    },
  ]

  db.resetTokens.clear()
  db.shares.clear()
  userSeq = 3
  postSeq = 4
  logSeq = 5
  resetSeq = 1
}

seed()

export function resetDb() {
  seed()
}

export function nextUserId() {
  userSeq += 1
  return `u-${userSeq}`
}

export function nextPostId() {
  postSeq += 1
  return `p-${postSeq}`
}

export function nextLogId() {
  logSeq += 1
  return `log-${logSeq}`
}

export function nextResetToken() {
  resetSeq += 1
  return `reset-${resetSeq}`
}

export function findUserByEmail(email: string) {
  return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
}

export function findUserById(id: string) {
  return db.users.find((u) => u.id === id)
}

export function findUserByUsername(username: string) {
  return db.users.find((u) => u.username.toLowerCase() === username.toLowerCase())
}

export function findPost(id: string) {
  return db.posts.find((p) => p.id === id)
}

export function tokenForUser(userId: string) {
  return `mock.${userId}`
}

export function userIdFromToken(token: string | null) {
  if (!token?.startsWith('mock.')) return null
  return token.slice(5)
}
