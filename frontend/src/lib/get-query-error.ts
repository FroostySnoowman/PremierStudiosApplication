import { ApiError } from '@/lib/api/client'

export type QueryErrorVariant = 'default' | 'destructive'

export type QueryErrorMeta = {
  title: string
  description: string
  variant: QueryErrorVariant
  showLoginLink: boolean
  status: number | null
}

function isLikelyNetworkError(error: unknown): boolean {
  if (!(error instanceof TypeError)) return false
  const m = error.message || ''
  return (
    m === 'Failed to fetch' ||
    m.includes('Load failed') ||
    m.includes('NetworkError') ||
    m.includes('network')
  )
}

/**
 * Maps fetch / API failures to user-facing copy. List endpoints normally return 200 + [];
 * errors here are usually 401, 5xx, or connectivity issues.
 */
export function getQueryErrorMeta(error: unknown): QueryErrorMeta {
  if (isLikelyNetworkError(error)) {
    return {
      title: 'Cannot reach the server',
      description:
        'The app could not connect to the API. If you are developing locally, start the Worker (for example `npm run dev` in the backend folder on port 8787) and keep Vite’s `/api` proxy or VITE_API_URL aligned with it.',
      variant: 'destructive',
      showLoginLink: false,
      status: null,
    }
  }

  if (error instanceof ApiError) {
    const status = error.status
    if (status === 401) {
      return {
        title: 'Sign in required',
        description:
          error.message ||
          'Your session may have expired. Sign in again to load this content.',
        variant: 'default',
        showLoginLink: true,
        status: 401,
      }
    }
    if (status === 403) {
      return {
        title: 'Access denied',
        description: error.message || 'You do not have permission to view this.',
        variant: 'default',
        showLoginLink: false,
        status: 403,
      }
    }
    if (status === 404) {
      return {
        title: 'Not found',
        description: error.message || 'We could not find what you were looking for.',
        variant: 'default',
        showLoginLink: false,
        status: 404,
      }
    }
    if (status >= 500) {
      return {
        title: 'Server error',
        description:
          error.message ||
          'Something went wrong on the server. Try again in a moment.',
        variant: 'destructive',
        showLoginLink: false,
        status,
      }
    }
    return {
      title: 'Request failed',
      description: error.message || `Something went wrong (HTTP ${status}).`,
      variant: 'destructive',
      showLoginLink: false,
      status,
    }
  }

  return {
    title: 'Something went wrong',
    description:
      error instanceof Error ? error.message : 'An unexpected error occurred.',
    variant: 'destructive',
    showLoginLink: false,
    status: null,
  }
}

/** Override title/description when the API returns 404 (resource-specific copy). */
export function applyNotFoundOverride(
  meta: QueryErrorMeta,
  override?: { title: string; description: string },
): QueryErrorMeta {
  if (meta.status !== 404 || !override) return meta
  return { ...meta, title: override.title, description: override.description }
}
