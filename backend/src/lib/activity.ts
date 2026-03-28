import type { Env } from '../types/env'

export async function logActivity(
  env: Env,
  input: {
    userId: string | null
    username: string | null
    action: string
    ip: string
    metadata?: Record<string, unknown>
  },
): Promise<void> {
  const id = crypto.randomUUID()
  const meta =
    input.metadata === undefined ? null : JSON.stringify(input.metadata)
  await env.DB.prepare(
    `INSERT INTO activity_logs (id, user_id, username, action, ip, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`,
  )
    .bind(
      id,
      input.userId,
      input.username,
      input.action,
      input.ip,
      meta,
    )
    .run()
}
