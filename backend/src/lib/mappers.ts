export interface UserRow {
  id: string
  username: string
  email: string
  role: string
  bio: string
  avatar_url: string | null
  preferences_json: string
}

export interface PostRow {
  id: string
  author_id: string
  title: string
  content_html: string
  tags_json: string
  cover_image_url: string | null
  visibility: string
  admin_made_private: number
  created_at: string
  updated_at: string
}

export interface ActivityRow {
  id: string
  user_id: string | null
  username: string | null
  action: string
  ip: string
  metadata_json: string | null
  created_at: string
}

export function mapUser(row: UserRow) {
  let preferences: { theme: string; emailNotifications: boolean } = {
    theme: 'system',
    emailNotifications: true,
  }
  try {
    const p = JSON.parse(row.preferences_json) as Record<string, unknown>
    if (p.theme === 'light' || p.theme === 'dark' || p.theme === 'system') {
      preferences = { ...preferences, theme: p.theme }
    }
    if (typeof p.emailNotifications === 'boolean') {
      preferences.emailNotifications = p.emailNotifications
    }
  } catch {
    /* keep defaults */
  }
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    preferences,
  }
}

export function mapPost(row: PostRow) {
  let tags: string[] = []
  try {
    const t = JSON.parse(row.tags_json) as unknown
    if (Array.isArray(t)) tags = t.map(String)
  } catch {
    tags = []
  }
  return {
    id: row.id,
    authorId: row.author_id,
    title: row.title,
    contentHtml: row.content_html,
    tags,
    coverImageUrl: row.cover_image_url,
    visibility: row.visibility,
    adminMadePrivate: row.admin_made_private === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapActivity(row: ActivityRow) {
  let metadata: Record<string, unknown> | undefined
  if (row.metadata_json) {
    try {
      metadata = JSON.parse(row.metadata_json) as Record<string, unknown>
    } catch {
      metadata = undefined
    }
  }
  return {
    id: row.id,
    userId: row.user_id,
    username: row.username,
    action: row.action,
    ip: row.ip,
    createdAt: row.created_at,
    ...(metadata ? { metadata } : {}),
  }
}
