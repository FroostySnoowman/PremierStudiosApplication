import type { Env } from '../types/env'

export async function getMaxPostsPerUser(env: Env): Promise<number> {
  const row = await env.DB.prepare(
    'SELECT value_int FROM app_settings WHERE key = ?',
  )
    .bind('max_posts_per_user')
    .first<{ value_int: number }>()
  return row?.value_int ?? 50
}
