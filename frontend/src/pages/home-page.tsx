import { useQuery } from '@tanstack/react-query'
import { Loader2, Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '@/components/empty-state'
import { PostCard } from '@/components/post-card'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import * as postsApi from '@/lib/api/posts'

export function HomePage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['posts', 'public', q],
    queryFn: () => postsApi.listPublicPosts(q || undefined),
  })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Public posts</h1>
        <p className="mt-1 text-muted-foreground">
          Search by title or content. Log in for authoring and private feeds.
        </p>
      </div>
      <div className="max-w-md space-y-2">
        <Label htmlFor="search">Search</Label>
        <Input
          id="search"
          placeholder="Search posts…"
          value={q}
          onChange={(e) => {
            const v = e.target.value
            setParams(v ? { q: v } : {}, { replace: true })
          }}
        />
      </div>
      {isLoading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading posts…
        </p>
      ) : isError ? (
        <QueryErrorAlert error={error} onRetry={() => void refetch()} />
      ) : data?.length ? (
        <ul className="grid gap-6 sm:grid-cols-2">
          {data.map((post) => (
            <li key={post.id}>
              <PostCard post={post} />
            </li>
          ))}
        </ul>
      ) : q.trim() ? (
        <EmptyState
          icon={Search}
          title="No matching posts"
          description="Try different keywords or clear the search to see all public posts."
        />
      ) : (
        <EmptyState
          icon={Search}
          title="No public posts yet"
          description="When authors publish, they will appear here."
        />
      )}
    </div>
  )
}
