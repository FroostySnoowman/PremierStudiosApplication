import type { PostRow } from './mappers'

export function canReadPost(
  post: PostRow,
  userId: string | null,
  role: string | null,
): boolean {
  if (post.visibility === 'public') return true
  if (!userId) return false
  if (post.author_id === userId) return true
  if (role === 'admin' && post.admin_made_private === 1) return true
  return false
}

/** Posts admins may list or moderate (compliance: exclude user-only private). */
export function adminCanAccessPost(post: PostRow): boolean {
  return post.visibility === 'public' || (post.visibility === 'private' && post.admin_made_private === 1)
}
