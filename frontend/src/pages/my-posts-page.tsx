import { useQuery } from '@tanstack/react-query'
import { FileText, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/empty-state'
import { PostCard } from '@/components/post-card'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import * as postsApi from '@/lib/api/posts'

export function MyPostsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['posts', 'mine'],
    queryFn: () => postsApi.listMyPosts(),
  })

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">My posts</h1>
          <p className="mt-1 text-muted-foreground">All posts you authored.</p>
        </div>
        <Link to="/posts/new" className={cn(buttonVariants({ size: 'sm' }))}>
          New post
        </Link>
      </div>
      {isLoading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading your posts…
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
          icon={FileText}
          title="No posts yet"
          description="When you publish, your posts show up here."
        >
          <Link to="/posts/new" className={cn(buttonVariants({ size: 'sm' }))}>
            Create your first post
          </Link>
        </EmptyState>
      )}
    </div>
  )
}
