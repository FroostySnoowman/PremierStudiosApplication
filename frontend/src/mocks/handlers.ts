import { http, HttpResponse, delay } from 'msw'
import type { Post, User } from '@/lib/api/types'
import {
  db,
  findPost,
  findUserByEmail,
  findUserById,
  findUserByUsername,
  nextLogId,
  nextPostId,
  nextResetToken,
  nextUserId,
  tokenForUser,
  userIdFromToken,
} from '@/mocks/db'

const API = '/api'

function getAuth(request: Request) {
  const h = request.headers.get('authorization')
  if (!h?.startsWith('Bearer ')) return null
  return userIdFromToken(h.slice(7).trim())
}

function mockIp(request: Request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '127.0.0.1'
}

function log(
  request: Request,
  action: string,
  userId: string | null,
  username: string | null,
  metadata?: Record<string, unknown>,
) {
  const id = nextLogId()
  db.activity.unshift({
    id,
    userId,
    username,
    action,
    ip: mockIp(request),
    createdAt: new Date().toISOString(),
    metadata,
  })
}

function canReadPost(post: Post, userId: string | null, role: User['role'] | null) {
  if (post.visibility === 'public') return true
  if (!userId) return false
  if (post.authorId === userId) return true
  if (role === 'admin' && post.adminMadePrivate) return true
  return false
}

function postCountForUser(authorId: string) {
  return db.posts.filter((p) => p.authorId === authorId).length
}

export const handlers = [
  http.post(`${API}/auth/register`, async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as {
      username?: string
      email?: string
      password?: string
    }
    if (!body.username || !body.email || !body.password) {
      return HttpResponse.json({ message: 'Invalid payload' }, { status: 400 })
    }
    if (findUserByEmail(body.email)) {
      return HttpResponse.json({ message: 'Email already registered' }, { status: 409 })
    }
    if (findUserByUsername(body.username)) {
      return HttpResponse.json({ message: 'Username taken' }, { status: 409 })
    }
    const id = nextUserId()
    const user: User = {
      id,
      username: body.username,
      email: body.email.toLowerCase(),
      role: 'user',
      bio: '',
      avatarUrl: null,
      preferences: { theme: 'system', emailNotifications: true },
    }
    db.users.push(user)
    db.passwords.set(user.email, body.password)
    log(request, 'user.register', user.id, user.username)
    const token = tokenForUser(user.id)
    return HttpResponse.json({ token, user })
  }),

  http.post(`${API}/auth/login`, async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as {
      email?: string
      password?: string
      rememberMe?: boolean
    }
    const user = body.email ? findUserByEmail(body.email) : undefined
    if (!user || !body.password || db.passwords.get(user.email) !== body.password) {
      return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 })
    }
    log(request, 'user.login', user.id, user.username, { rememberMe: !!body.rememberMe })
    const token = tokenForUser(user.id)
    return HttpResponse.json({ token, user })
  }),

  http.post(`${API}/auth/forgot-password`, async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as { email?: string }
    const user = body.email ? findUserByEmail(body.email) : undefined
    if (user) {
      const token = nextResetToken()
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()
      db.resetTokens.set(token, { userId: user.id, expiresAt })
      log(request, 'auth.forgot_password', user.id, user.username)
    }
    return HttpResponse.json({ ok: true })
  }),

  http.post(`${API}/auth/reset-password`, async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as { token?: string; password?: string }
    const rec = body.token ? db.resetTokens.get(body.token) : undefined
    if (!rec || new Date(rec.expiresAt) < new Date() || !body.password) {
      return HttpResponse.json({ message: 'Invalid or expired token' }, { status: 400 })
    }
    db.passwords.set(findUserById(rec.userId)!.email, body.password)
    db.resetTokens.delete(body.token!)
    log(request, 'auth.reset_password', rec.userId, findUserById(rec.userId)?.username ?? null)
    return HttpResponse.json({ ok: true })
  }),

  http.get(`${API}/auth/me`, ({ request }) => {
    const uid = getAuth(request)
    if (!uid) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const user = findUserById(uid)
    if (!user) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    return HttpResponse.json(user)
  }),

  http.get(`${API}/posts`, ({ request }) => {
    const url = new URL(request.url)
    const search = (url.searchParams.get('search') ?? '').toLowerCase()
    let list = db.posts.filter((p) => p.visibility === 'public')
    if (search) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.contentHtml.toLowerCase().includes(search),
      )
    }
    return HttpResponse.json(list)
  }),

  http.get(`${API}/posts/:id`, ({ request, params }) => {
    const id = params.id as string
    const post = findPost(id)
    if (!post) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    const uid = getAuth(request)
    const user = uid ? findUserById(uid) : null
    const role = user?.role ?? null
    if (!canReadPost(post, uid, role)) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }
    return HttpResponse.json(post)
  }),

  http.get(`${API}/posts/mine`, ({ request }) => {
    const uid = getAuth(request)
    if (!uid) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const mine = db.posts.filter((p) => p.authorId === uid)
    return HttpResponse.json(mine)
  }),

  http.get(`${API}/posts/private`, ({ request }) => {
    const uid = getAuth(request)
    if (!uid) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const list = db.posts.filter((p) => p.authorId === uid && p.visibility === 'private')
    return HttpResponse.json(list)
  }),

  http.post(`${API}/posts`, async ({ request }) => {
    await delay(150)
    const uid = getAuth(request)
    if (!uid) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const count = postCountForUser(uid)
    if (count >= db.settings.maxPostsPerUser) {
      return HttpResponse.json({ message: 'Post limit reached' }, { status: 403 })
    }
    const body = (await request.json()) as Partial<Post>
    const now = new Date().toISOString()
    const post: Post = {
      id: nextPostId(),
      authorId: uid,
      title: String(body.title ?? 'Untitled'),
      contentHtml: String(body.contentHtml ?? ''),
      tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
      coverImageUrl: body.coverImageUrl ?? null,
      visibility: body.visibility === 'private' ? 'private' : 'public',
      adminMadePrivate: false,
      createdAt: now,
      updatedAt: now,
    }
    db.posts.push(post)
    const u = findUserById(uid)
    log(request, 'post.create', uid, u?.username ?? null, { postId: post.id })
    return HttpResponse.json(post)
  }),

  http.patch(`${API}/posts/:id`, async ({ request, params }) => {
    await delay(150)
    const uid = getAuth(request)
    if (!uid) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const id = params.id as string
    const post = findPost(id)
    if (!post || post.authorId !== uid) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }
    const body = (await request.json()) as Partial<Post>
    if (body.title !== undefined) post.title = String(body.title)
    if (body.contentHtml !== undefined) post.contentHtml = String(body.contentHtml)
    if (body.tags !== undefined) post.tags = body.tags.map(String)
    if (body.coverImageUrl !== undefined) post.coverImageUrl = body.coverImageUrl
    if (body.visibility !== undefined) {
      post.visibility = body.visibility === 'private' ? 'private' : 'public'
      if (post.visibility === 'public') post.adminMadePrivate = false
    }
    post.updatedAt = new Date().toISOString()
    log(request, 'post.update', uid, findUserById(uid)?.username ?? null, { postId: id })
    return HttpResponse.json(post)
  }),

  http.delete(`${API}/posts/:id`, ({ request, params }) => {
    const uid = getAuth(request)
    if (!uid) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const id = params.id as string
    const idx = db.posts.findIndex((p) => p.id === id)
    if (idx === -1 || db.posts[idx].authorId !== uid) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }
    db.posts.splice(idx, 1)
    log(request, 'post.delete', uid, findUserById(uid)?.username ?? null, { postId: id })
    return HttpResponse.json({ ok: true })
  }),

  http.post(`${API}/posts/:id/share`, ({ request, params }) => {
    const uid = getAuth(request)
    if (!uid) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const id = params.id as string
    const post = findPost(id)
    if (!post || post.authorId !== uid) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }
    const token = `share-${crypto.randomUUID().slice(0, 8)}`
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    db.shares.set(token, { postId: post.id, expiresAt })
    log(request, 'post.share_create', uid, findUserById(uid)?.username ?? null, {
      postId: id,
    })
    const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/share/${token}`
    return HttpResponse.json({ token, expiresAt, url })
  }),

  http.get(`${API}/share/:token`, ({ params }) => {
    const token = params.token as string
    const rec = db.shares.get(token)
    if (!rec || new Date(rec.expiresAt) < new Date()) {
      return HttpResponse.json({ message: 'Invalid or expired link' }, { status: 404 })
    }
    const post = findPost(rec.postId)
    if (!post) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    return HttpResponse.json(post)
  }),

  http.get(`${API}/users/:username`, ({ params }) => {
    const username = params.username as string
    const user = findUserByUsername(username)
    if (!user) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    const posts = db.posts.filter(
      (p) => p.authorId === user.id && p.visibility === 'public',
    )
    return HttpResponse.json({
      user: {
        id: user.id,
        username: user.username,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
      },
      posts,
    })
  }),

  http.patch(`${API}/users/me`, async ({ request }) => {
    await delay(100)
    const uid = getAuth(request)
    if (!uid) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const user = findUserById(uid)
    if (!user) return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    const body = (await request.json()) as {
      bio?: string
      avatarUrl?: string | null
      preferences?: Partial<{ theme: string; emailNotifications: boolean }>
    }
    if (body.bio !== undefined) user.bio = String(body.bio)
    if (body.avatarUrl !== undefined) user.avatarUrl = body.avatarUrl
    if (body.preferences) {
      if (body.preferences.theme === 'light' || body.preferences.theme === 'dark' || body.preferences.theme === 'system') {
        user.preferences.theme = body.preferences.theme
      }
      if (typeof body.preferences.emailNotifications === 'boolean') {
        user.preferences.emailNotifications = body.preferences.emailNotifications
      }
    }
    log(request, 'user.profile_update', uid, user.username)
    return HttpResponse.json(user)
  }),

  http.get(`${API}/admin/posts`, ({ request }) => {
    const uid = getAuth(request)
    const user = uid ? findUserById(uid) : null
    if (!user || user.role !== 'admin') {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 })
    }
    const url = new URL(request.url)
    const v = url.searchParams.get('visibility')
    let list = db.posts.filter(
      (p) => p.visibility === 'public' || (p.visibility === 'private' && p.adminMadePrivate),
    )
    if (v === 'public') list = list.filter((p) => p.visibility === 'public')
    if (v === 'private') list = list.filter((p) => p.visibility === 'private')
    return HttpResponse.json(list)
  }),

  http.patch(`${API}/admin/posts/:id`, async ({ request, params }) => {
    await delay(100)
    const uid = getAuth(request)
    const admin = uid ? findUserById(uid) : null
    if (!admin || admin.role !== 'admin') {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 })
    }
    const id = params.id as string
    const post = findPost(id)
    if (!post) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    if (post.visibility === 'private' && !post.adminMadePrivate) {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 })
    }
    const body = (await request.json()) as Partial<Post>
    if (body.title !== undefined) post.title = String(body.title)
    if (body.contentHtml !== undefined) post.contentHtml = String(body.contentHtml)
    if (body.tags !== undefined) post.tags = body.tags.map(String)
    if (body.coverImageUrl !== undefined) post.coverImageUrl = body.coverImageUrl
    if (body.visibility === 'private') {
      post.visibility = 'private'
      post.adminMadePrivate = true
    }
    if (body.visibility === 'public') {
      post.visibility = 'public'
      post.adminMadePrivate = false
    }
    post.updatedAt = new Date().toISOString()
    log(request, 'admin.post_update', admin.id, admin.username, { postId: id })
    return HttpResponse.json(post)
  }),

  http.post(`${API}/admin/users/:id/promote`, ({ request, params }) => {
    const uid = getAuth(request)
    const admin = uid ? findUserById(uid) : null
    if (!admin || admin.role !== 'admin') {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 })
    }
    const targetId = params.id as string
    const target = findUserById(targetId)
    if (!target) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    target.role = 'admin'
    log(request, 'admin.promote', admin.id, admin.username, { promotedUserId: targetId })
    return HttpResponse.json(target)
  }),

  http.get(`${API}/admin/activity`, ({ request }) => {
    const uid = getAuth(request)
    const user = uid ? findUserById(uid) : null
    if (!user || user.role !== 'admin') {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 })
    }
    return HttpResponse.json(db.activity)
  }),

  http.get(`${API}/admin/settings`, ({ request }) => {
    const uid = getAuth(request)
    const user = uid ? findUserById(uid) : null
    if (!user || user.role !== 'admin') {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 })
    }
    return HttpResponse.json(db.settings)
  }),

  http.patch(`${API}/admin/settings`, async ({ request }) => {
    const uid = getAuth(request)
    const user = uid ? findUserById(uid) : null
    if (!user || user.role !== 'admin') {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 })
    }
    const body = (await request.json()) as { maxPostsPerUser?: number }
    if (body.maxPostsPerUser !== undefined) {
      const n = Number(body.maxPostsPerUser)
      if (Number.isFinite(n) && n >= 1 && n <= 10000) {
        db.settings.maxPostsPerUser = Math.floor(n)
      }
    }
    log(request, 'admin.settings_update', user.id, user.username)
    return HttpResponse.json(db.settings)
  }),
]
