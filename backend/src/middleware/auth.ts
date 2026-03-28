import { createMiddleware } from 'hono/factory'
import { verifyUserToken } from '../lib/jwt'
import { mapUser, type UserRow } from '../lib/mappers'
import type { Env } from '../types/env'

export type AuthVariables = {
  userId: string | null
  user: ReturnType<typeof mapUser> | null
}

export const loadAuth = createMiddleware<{ Bindings: Env; Variables: AuthVariables }>(
  async (c, next) => {
    c.set('userId', null)
    c.set('user', null)
    const h = c.req.header('authorization')
    if (!h?.startsWith('Bearer ')) {
      await next()
      return
    }
    const token = h.slice(7).trim()
    const uid = await verifyUserToken(c.env, token)
    if (!uid) {
      await next()
      return
    }
    const row = await c.env.DB.prepare(
      `SELECT id, username, email, role, bio, avatar_url, preferences_json FROM users WHERE id = ?`,
    )
      .bind(uid)
      .first<UserRow>()
    if (row) {
      c.set('userId', uid)
      c.set('user', mapUser(row))
    }
    await next()
  },
)

export const requireUser = createMiddleware<{ Bindings: Env; Variables: AuthVariables }>(
  async (c, next) => {
    if (!c.get('user')) {
      return c.json({ message: 'Unauthorized' }, 401)
    }
    await next()
  },
)

export const requireAdmin = createMiddleware<{ Bindings: Env; Variables: AuthVariables }>(
  async (c, next) => {
    const u = c.get('user')
    if (!u || u.role !== 'admin') {
      return c.json({ message: 'Forbidden' }, 403)
    }
    await next()
  },
)
