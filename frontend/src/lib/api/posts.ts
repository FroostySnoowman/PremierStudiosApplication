import { apiRequest } from '@/lib/api/client'
import type { Post, PostVisibility, ShareLinkResponse } from '@/lib/api/types'

export interface PostPayload {
  title: string
  contentHtml: string
  tags: string[]
  coverImageUrl: string | null
  visibility: PostVisibility
}

export function listPublicPosts(search?: string) {
  const q = search ? `?search=${encodeURIComponent(search)}` : ''
  return apiRequest<Post[]>(`/posts${q}`, { method: 'GET' })
}

export function getPost(id: string) {
  return apiRequest<Post>(`/posts/${id}`, { method: 'GET' })
}

export function listMyPosts() {
  return apiRequest<Post[]>('/posts/mine', { method: 'GET' })
}

export function listPrivatePosts() {
  return apiRequest<Post[]>('/posts/private', { method: 'GET' })
}

export function createPost(body: PostPayload) {
  return apiRequest<Post>('/posts', { method: 'POST', json: body })
}

export function updatePost(id: string, body: Partial<PostPayload>) {
  return apiRequest<Post>(`/posts/${id}`, { method: 'PATCH', json: body })
}

export function deletePost(id: string) {
  return apiRequest<{ ok: true }>(`/posts/${id}`, { method: 'DELETE' })
}

export function createShareLink(postId: string) {
  return apiRequest<ShareLinkResponse>(`/posts/${postId}/share`, { method: 'POST' })
}
