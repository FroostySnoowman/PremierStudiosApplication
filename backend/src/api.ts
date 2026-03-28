import { Hono } from 'hono'
import { hashPassword, verifyPassword } from './lib/password'
import { signUserToken } from './lib/jwt'
import { clientIp } from './lib/ip'
import { logActivity } from './lib/activity'
import { getMaxPostsPerUser } from './lib/settings'
import {
  mapUser,
  mapPost,
  mapActivity,
  type UserRow,
  type PostRow,
  type ActivityRow,
} from './lib/mappers'
import { canReadPost, adminCanAccessPost } from './lib/posts-policy'
import { sha256Hex } from './lib/token-hash'
import { loadAuth, requireUser, requireAdmin, type AuthVariables } from './middleware/auth'
import type { Env } from './types/env'

const api = new Hono<{ Bindings: Env; Variables: AuthVariables }>()

api.use('*', loadAuth)

api.post('/auth/register', async (c) => {
  const body = await c.req.json<{ username?: string; email?: string; password?: string }>()
  if (!body.username || !body.email || !body.password) {
    return c.json({ message: 'Invalid payload' }, 400)
  }
  const email = body.email.toLowerCase()
  const dupE = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first()
  if (dupE) return c.json({ message: 'Email already registered' }, 409)
  const dupU = await c.env.DB.prepare(
    'SELECT id FROM users WHERE lower(username) = lower(?)',
  )
    .bind(body.username)
    .first()
  if (dupU) return c.json({ message: 'Username taken' }, 409)
  const id = crypto.randomUUID()
  const password_hash = await hashPassword(body.password)
  const prefs = JSON.stringify({ theme: 'system', emailNotifications: true })
  await c.env.DB.prepare(
    `INSERT INTO users (id, username, email, password_hash, role, bio, avatar_url, preferences_json, created_at)
     VALUES (?, ?, ?, ?, 'user', '', NULL, ?, datetime('now'))`,
  )
    .bind(id, body.username, email, password_hash, prefs)
    .run()
  const row = await c.env.DB.prepare(
    `SELECT id, username, email, role, bio, avatar_url, preferences_json FROM users WHERE id = ?`,
  )
    .bind(id)
    .first<UserRow>()
  if (!row) return c.json({ message: 'Server error' }, 500)
  const user = mapUser(row)
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: id,
    username: user.username,
    action: 'user.register',
    ip,
  })
  const token = await signUserToken(c.env, id, false)
  return c.json({ token, user })
})

api.post('/auth/login', async (c) => {
  const body = await c.req.json<{
    email?: string
    password?: string
    rememberMe?: boolean
  }>()
  const email = body.email?.toLowerCase()
  if (!email || !body.password) {
    return c.json({ message: 'Invalid credentials' }, 401)
  }
  const row = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow & { password_hash: string }>()
  if (!row || !(await verifyPassword(body.password, row.password_hash))) {
    return c.json({ message: 'Invalid credentials' }, 401)
  }
  const user = mapUser(row)
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: user.id,
    username: user.username,
    action: 'user.login',
    ip,
    metadata: { rememberMe: !!body.rememberMe },
  })
  const token = await signUserToken(c.env, user.id, !!body.rememberMe)
  return c.json({ token, user })
})

api.post('/auth/forgot-password', async (c) => {
  const body = await c.req.json<{ email?: string }>()
  const email = body.email?.toLowerCase()
  if (email) {
    const row = await c.env.DB.prepare('SELECT id, username FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string; username: string }>()
    if (row) {
      const rawToken = crypto.randomUUID()
      const tokenHash = await sha256Hex(rawToken)
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()
      await c.env.DB.prepare('DELETE FROM password_resets WHERE user_id = ?')
        .bind(row.id)
        .run()
      await c.env.DB.prepare(
        'INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
      )
        .bind(tokenHash, row.id, expiresAt)
        .run()
      const ip = clientIp(c.req.raw)
      await logActivity(c.env, {
        userId: row.id,
        username: row.username,
        action: 'auth.forgot_password',
        ip,
      })
      console.log(
        `[dev] password reset for ${email}: token=${rawToken} (expires ${expiresAt}) — integrate email in production`,
      )
    }
  }
  return c.json({ ok: true })
})

api.post('/auth/reset-password', async (c) => {
  const body = await c.req.json<{ token?: string; password?: string }>()
  if (!body.token || !body.password) {
    return c.json({ message: 'Invalid or expired token' }, 400)
  }
  const tokenHash = await sha256Hex(body.token)
  const rec = await c.env.DB.prepare(
    'SELECT user_id, expires_at FROM password_resets WHERE token_hash = ?',
  )
    .bind(tokenHash)
    .first<{ user_id: string; expires_at: string }>()
  if (!rec || new Date(rec.expires_at) < new Date()) {
    return c.json({ message: 'Invalid or expired token' }, 400)
  }
  const password_hash = await hashPassword(body.password)
  await c.env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .bind(password_hash, rec.user_id)
    .run()
  await c.env.DB.prepare('DELETE FROM password_resets WHERE token_hash = ?')
    .bind(tokenHash)
    .run()
  const urow = await c.env.DB.prepare('SELECT username FROM users WHERE id = ?')
    .bind(rec.user_id)
    .first<{ username: string }>()
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: rec.user_id,
    username: urow?.username ?? null,
    action: 'auth.reset_password',
    ip,
  })
  return c.json({ ok: true })
})

api.get('/auth/me', requireUser, async (c) => {
  return c.json(c.get('user'))
})

api.get('/posts', async (c) => {
  const search = (c.req.query('search') ?? '').toLowerCase()
  let q =
    "SELECT * FROM posts WHERE visibility = 'public'"
  const binds: string[] = []
  if (search) {
    q += ' AND (LOWER(title) LIKE ? OR LOWER(content_html) LIKE ?)'
    const term = `%${search}%`
    binds.push(term, term)
  }
  q += " ORDER BY updated_at DESC"
  const stmt = c.env.DB.prepare(q)
  const res = binds.length ? await stmt.bind(...binds).all<PostRow>() : await stmt.all<PostRow>()
  return c.json((res.results ?? []).map(mapPost))
})

api.get('/posts/mine', requireUser, async (c) => {
  const uid = c.get('user')!.id
  const res = await c.env.DB.prepare(
    'SELECT * FROM posts WHERE author_id = ? ORDER BY updated_at DESC',
  )
    .bind(uid)
    .all<PostRow>()
  return c.json((res.results ?? []).map(mapPost))
})

api.get('/posts/private', requireUser, async (c) => {
  const uid = c.get('user')!.id
  const res = await c.env.DB.prepare(
    `SELECT * FROM posts WHERE author_id = ? AND visibility = 'private' ORDER BY updated_at DESC`,
  )
    .bind(uid)
    .all<PostRow>()
  return c.json((res.results ?? []).map(mapPost))
})

api.get('/posts/:id', async (c) => {
  const id = c.req.param('id')
  const row = await c.env.DB.prepare('SELECT * FROM posts WHERE id = ?')
    .bind(id)
    .first<PostRow>()
  if (!row) return c.json({ message: 'Not found' }, 404)
  const uid = c.get('userId')
  const role = c.get('user')?.role ?? null
  if (!canReadPost(row, uid, role)) {
    return c.json({ message: 'Not found' }, 404)
  }
  return c.json(mapPost(row))
})

api.post('/posts', requireUser, async (c) => {
  const uid = c.get('user')!.id
  const countRow = await c.env.DB.prepare(
    'SELECT COUNT(*) as n FROM posts WHERE author_id = ?',
  )
    .bind(uid)
    .first<{ n: number }>()
  const count = countRow?.n ?? 0
  const max = await getMaxPostsPerUser(c.env)
  if (count >= max) {
    return c.json({ message: 'Post limit reached' }, 403)
  }
  const body = await c.req.json<{
    title?: string
    contentHtml?: string
    tags?: string[]
    coverImageUrl?: string | null
    visibility?: string
  }>()
  const id = crypto.randomUUID()
  const tagsJson = JSON.stringify(Array.isArray(body.tags) ? body.tags.map(String) : [])
  const visibility = body.visibility === 'private' ? 'private' : 'public'
  await c.env.DB.prepare(
    `INSERT INTO posts (id, author_id, title, content_html, tags_json, cover_image_url, visibility, admin_made_private, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, datetime('now'), datetime('now'))`,
  )
    .bind(
      id,
      uid,
      String(body.title ?? 'Untitled'),
      String(body.contentHtml ?? ''),
      tagsJson,
      body.coverImageUrl ?? null,
      visibility,
    )
    .run()
  const row = await c.env.DB.prepare('SELECT * FROM posts WHERE id = ?')
    .bind(id)
    .first<PostRow>()
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: uid,
    username: c.get('user')!.username,
    action: 'post.create',
    ip,
    metadata: { postId: id },
  })
  return c.json(mapPost(row!))
})

api.patch('/posts/:id', requireUser, async (c) => {
  const uid = c.get('user')!.id
  const id = c.req.param('id')
  const row = await c.env.DB.prepare('SELECT * FROM posts WHERE id = ?')
    .bind(id)
    .first<PostRow>()
  if (!row || row.author_id !== uid) {
    return c.json({ message: 'Not found' }, 404)
  }
  const body = await c.req.json<{
    title?: string
    contentHtml?: string
    tags?: string[]
    coverImageUrl?: string | null
    visibility?: string
  }>()
  let title = row.title
  let content_html = row.content_html
  let tags_json = row.tags_json
  let cover_image_url = row.cover_image_url
  let visibility = row.visibility
  let admin_made_private = row.admin_made_private
  if (body.title !== undefined) title = String(body.title)
  if (body.contentHtml !== undefined) content_html = String(body.contentHtml)
  if (body.tags !== undefined) tags_json = JSON.stringify(body.tags.map(String))
  if (body.coverImageUrl !== undefined) cover_image_url = body.coverImageUrl
  if (body.visibility !== undefined) {
    visibility = body.visibility === 'private' ? 'private' : 'public'
    if (visibility === 'public') admin_made_private = 0
  }
  await c.env.DB.prepare(
    `UPDATE posts SET title = ?, content_html = ?, tags_json = ?, cover_image_url = ?, visibility = ?, admin_made_private = ?, updated_at = datetime('now') WHERE id = ?`,
  )
    .bind(title, content_html, tags_json, cover_image_url, visibility, admin_made_private, id)
    .run()
  const updated = await c.env.DB.prepare('SELECT * FROM posts WHERE id = ?')
    .bind(id)
    .first<PostRow>()
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: uid,
    username: c.get('user')!.username,
    action: 'post.update',
    ip,
    metadata: { postId: id },
  })
  return c.json(mapPost(updated!))
})

api.delete('/posts/:id', requireUser, async (c) => {
  const uid = c.get('user')!.id
  const id = c.req.param('id')
  const row = await c.env.DB.prepare('SELECT author_id FROM posts WHERE id = ?')
    .bind(id)
    .first<{ author_id: string }>()
  if (!row || row.author_id !== uid) {
    return c.json({ message: 'Not found' }, 404)
  }
  await c.env.DB.prepare('DELETE FROM share_links WHERE post_id = ?').bind(id).run()
  await c.env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(id).run()
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: uid,
    username: c.get('user')!.username,
    action: 'post.delete',
    ip,
    metadata: { postId: id },
  })
  return c.json({ ok: true })
})

api.post('/posts/:id/share', requireUser, async (c) => {
  const uid = c.get('user')!.id
  const id = c.req.param('id')
  const row = await c.env.DB.prepare('SELECT * FROM posts WHERE id = ?')
    .bind(id)
    .first<PostRow>()
  if (!row || row.author_id !== uid) {
    return c.json({ message: 'Not found' }, 404)
  }
  const token = `share-${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  await c.env.DB.prepare(
    'INSERT OR REPLACE INTO share_links (token, post_id, expires_at) VALUES (?, ?, ?)',
  )
    .bind(token, id, expiresAt)
    .run()
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: uid,
    username: c.get('user')!.username,
    action: 'post.share_create',
    ip,
    metadata: { postId: id },
  })
  const base = c.env.FRONTEND_URL.replace(/\/$/, '')
  const url = `${base}/share/${token}`
  return c.json({ token, expiresAt, url })
})

api.get('/share/:token', async (c) => {
  const token = c.req.param('token')
  const link = await c.env.DB.prepare(
    'SELECT post_id, expires_at FROM share_links WHERE token = ?',
  )
    .bind(token)
    .first<{ post_id: string; expires_at: string }>()
  if (!link || new Date(link.expires_at) < new Date()) {
    return c.json({ message: 'Invalid or expired link' }, 404)
  }
  const row = await c.env.DB.prepare('SELECT * FROM posts WHERE id = ?')
    .bind(link.post_id)
    .first<PostRow>()
  if (!row) return c.json({ message: 'Not found' }, 404)
  return c.json(mapPost(row))
})

api.get('/users/:username', async (c) => {
  const username = c.req.param('username')
  const row = await c.env.DB.prepare(
    'SELECT id, username, email, role, bio, avatar_url, preferences_json FROM users WHERE lower(username) = lower(?)',
  )
    .bind(username)
    .first<UserRow>()
  if (!row) return c.json({ message: 'Not found' }, 404)
  const user = mapUser(row)
  const res = await c.env.DB.prepare(
    `SELECT * FROM posts WHERE author_id = ? AND visibility = 'public' ORDER BY updated_at DESC`,
  )
    .bind(user.id)
    .all<PostRow>()
  return c.json({
    user: {
      id: user.id,
      username: user.username,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
    },
    posts: (res.results ?? []).map(mapPost),
  })
})

api.patch('/users/me', requireUser, async (c) => {
  const uid = c.get('user')!.id
  const body = await c.req.json<{
    bio?: string
    avatarUrl?: string | null
    preferences?: Partial<{ theme: string; emailNotifications: boolean }>
  }>()
  const row = await c.env.DB.prepare(
    `SELECT id, username, email, role, bio, avatar_url, preferences_json FROM users WHERE id = ?`,
  )
    .bind(uid)
    .first<UserRow>()
  if (!row) return c.json({ message: 'Unauthorized' }, 401)
  const current = mapUser(row)
  let prefs = { ...current.preferences }
  let bio = row.bio
  let avatar_url = row.avatar_url
  if (body.bio !== undefined) bio = String(body.bio)
  if (body.avatarUrl !== undefined) avatar_url = body.avatarUrl
  if (body.preferences) {
    if (
      body.preferences.theme === 'light' ||
      body.preferences.theme === 'dark' ||
      body.preferences.theme === 'system'
    ) {
      prefs.theme = body.preferences.theme
    }
    if (typeof body.preferences.emailNotifications === 'boolean') {
      prefs.emailNotifications = body.preferences.emailNotifications
    }
  }
  await c.env.DB.prepare(
    'UPDATE users SET bio = ?, avatar_url = ?, preferences_json = ? WHERE id = ?',
  )
    .bind(bio, avatar_url, JSON.stringify(prefs), uid)
    .run()
  const fresh = await c.env.DB.prepare(
    `SELECT id, username, email, role, bio, avatar_url, preferences_json FROM users WHERE id = ?`,
  )
    .bind(uid)
    .first<UserRow>()
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: uid,
    username: c.get('user')!.username,
    action: 'user.profile_update',
    ip,
  })
  return c.json(mapUser(fresh!))
})

api.get('/admin/posts', requireAdmin, async (c) => {
  const v = c.req.query('visibility')
  let q = `SELECT * FROM posts WHERE (visibility = 'public' OR (visibility = 'private' AND admin_made_private = 1))`
  if (v === 'public') q += ` AND visibility = 'public'`
  if (v === 'private') q += ` AND visibility = 'private'`
  q += ' ORDER BY updated_at DESC'
  const res = await c.env.DB.prepare(q).all<PostRow>()
  const rows = (res.results ?? []).filter(adminCanAccessPost)
  return c.json(rows.map(mapPost))
})

api.patch('/admin/posts/:id', requireAdmin, async (c) => {
  const admin = c.get('user')!
  const id = c.req.param('id')
  const row = await c.env.DB.prepare('SELECT * FROM posts WHERE id = ?')
    .bind(id)
    .first<PostRow>()
  if (!row) return c.json({ message: 'Not found' }, 404)
  if (row.visibility === 'private' && row.admin_made_private !== 1) {
    return c.json({ message: 'Forbidden' }, 403)
  }
  const body = await c.req.json<{
    title?: string
    contentHtml?: string
    tags?: string[]
    coverImageUrl?: string | null
    visibility?: string
  }>()
  let title = row.title
  let content_html = row.content_html
  let tags_json = row.tags_json
  let cover_image_url = row.cover_image_url
  let visibility = row.visibility
  let admin_made_private = row.admin_made_private
  if (body.title !== undefined) title = String(body.title)
  if (body.contentHtml !== undefined) content_html = String(body.contentHtml)
  if (body.tags !== undefined) tags_json = JSON.stringify(body.tags.map(String))
  if (body.coverImageUrl !== undefined) cover_image_url = body.coverImageUrl
  if (body.visibility === 'private') {
    visibility = 'private'
    admin_made_private = 1
  }
  if (body.visibility === 'public') {
    visibility = 'public'
    admin_made_private = 0
  }
  await c.env.DB.prepare(
    `UPDATE posts SET title = ?, content_html = ?, tags_json = ?, cover_image_url = ?, visibility = ?, admin_made_private = ?, updated_at = datetime('now') WHERE id = ?`,
  )
    .bind(title, content_html, tags_json, cover_image_url, visibility, admin_made_private, id)
    .run()
  const updated = await c.env.DB.prepare('SELECT * FROM posts WHERE id = ?')
    .bind(id)
    .first<PostRow>()
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: admin.id,
    username: admin.username,
    action: 'admin.post_update',
    ip,
    metadata: { postId: id },
  })
  return c.json(mapPost(updated!))
})

api.post('/admin/users/:id/promote', requireAdmin, async (c) => {
  const admin = c.get('user')!
  const targetId = c.req.param('id')
  const row = await c.env.DB.prepare(
    'SELECT id, username, email, role, bio, avatar_url, preferences_json FROM users WHERE id = ?',
  )
    .bind(targetId)
    .first<UserRow>()
  if (!row) return c.json({ message: 'Not found' }, 404)
  await c.env.DB.prepare(`UPDATE users SET role = 'admin' WHERE id = ?`)
    .bind(targetId)
    .run()
  const fresh = await c.env.DB.prepare(
    'SELECT id, username, email, role, bio, avatar_url, preferences_json FROM users WHERE id = ?',
  )
    .bind(targetId)
    .first<UserRow>()
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: admin.id,
    username: admin.username,
    action: 'admin.promote',
    ip,
    metadata: { promotedUserId: targetId },
  })
  return c.json(mapUser(fresh!))
})

api.get('/admin/activity', requireAdmin, async (c) => {
  const res = await c.env.DB.prepare(
    'SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 500',
  ).all<ActivityRow>()
  return c.json((res.results ?? []).map(mapActivity))
})

api.get('/admin/settings', requireAdmin, async (c) => {
  const max = await getMaxPostsPerUser(c.env)
  return c.json({ maxPostsPerUser: max })
})

api.patch('/admin/settings', requireAdmin, async (c) => {
  const admin = c.get('user')!
  const body = await c.req.json<{ maxPostsPerUser?: number }>()
  if (body.maxPostsPerUser !== undefined) {
    const n = Number(body.maxPostsPerUser)
    if (Number.isFinite(n) && n >= 1 && n <= 10000) {
      await c.env.DB.prepare(
        'INSERT INTO app_settings (key, value_int) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_int = excluded.value_int',
      )
        .bind('max_posts_per_user', Math.floor(n))
        .run()
    }
  }
  const ip = clientIp(c.req.raw)
  await logActivity(c.env, {
    userId: admin.id,
    username: admin.username,
    action: 'admin.settings_update',
    ip,
  })
  const max = await getMaxPostsPerUser(c.env)
  return c.json({ maxPostsPerUser: max })
})

export { api }
