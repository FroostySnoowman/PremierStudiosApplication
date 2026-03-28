import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { api } from './api'
import type { Env } from './types/env'

function allowedOrigins(env: Env): string[] {
  const raw = [env.CORS_ORIGIN, env.FRONTEND_URL]
  const out = new Set<string>()
  for (const v of raw) {
    if (!v) continue
    for (const part of v.split(',')) {
      const t = part.trim()
      if (t) out.add(t)
    }
  }
  return [...out]
}

const app = new Hono<{ Bindings: Env }>()

app.use(
  '*',
  cors({
    origin: (origin, c) => {
      const allowed = allowedOrigins(c.env)
      if (origin && allowed.includes(origin)) return origin
      return allowed[0] ?? '*'
    },
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    maxAge: 86400,
  }),
)

app.route('/api', api)

export default app
