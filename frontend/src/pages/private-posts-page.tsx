import { useQuery } from '@tanstack/react-query'
import { Lock, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/empty-state'
import { PostCard } from '@/components/post-card'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import * as postsApi from '@/lib/api/posts'

export function PrivatePostsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['posts', 'private'],
    queryFn: () => postsApi.listPrivatePosts(),
  })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Private posts</h1>
        <p className="mt-1 text-muted-foreground">
          Posts you marked private. Admin moderation queue uses separate tooling.
        </p>
      </div>
      {isLoading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading private posts…
        </p>
      ) : isError ? (
        <QueryErrorAlert error={error} onRetry={() => void refetch()} />
      ) : data?.length ? (
        <ul className="grid gap-6 sm:grid-cols-2">
          {data.map((post) => (
            <li key={post.id}>
              <PostCard post={post} showVisibility />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Lock}
          title="No private posts"
          description="Create a post and set visibility to private to see it here."
        >
          <Link to="/posts/new" className={cn(buttonVariants({ size: 'sm' }))}>
            Write a private post
          </Link>
        </EmptyState>
      )}
    </div>
  )
}
