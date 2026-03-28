import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { HtmlPreview } from '@/components/html-preview'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import * as shareApi from '@/lib/api/share'

export function SharePage() {
  const { token } = useParams<{ token: string }>()

  const { data: post, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['share', token],
    queryFn: () => shareApi.getPostByShareToken(token!),
    enabled: !!token,
  })

  if (!token) return null
  if (isLoading) {
    return (
      <p className="flex items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Loading shared post…
      </p>
    )
  }
  if (isError || !post) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center space-y-4 text-center">
        {isError ? (
          <QueryErrorAlert
            className="w-full text-left"
            error={error}
            onRetry={() => void refetch()}
            notFound={{
              title: 'Link invalid or expired',
              description:
                'This share link is no longer valid. Ask the author for a new link.',
            }}
          />
        ) : (
          <p className="text-muted-foreground">Could not load the shared post.</p>
        )}
        <Link to="/" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          Home
        </Link>
      </div>
    )
  }

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <p className="text-sm text-muted-foreground">Shared view · read-only</p>
      {post.coverImageUrl ? (
        <div className="overflow-hidden rounded-lg border">
          <img src={post.coverImageUrl} alt="" className="max-h-72 w-full object-cover" />
        </div>
      ) : null}
      <header className="space-y-2 text-left">
        <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
        <Badge variant="outline">{post.visibility}</Badge>
      </header>
      <HtmlPreview
        className="prose prose-neutral dark:prose-invert max-w-none text-left"
        html={post.contentHtml}
      />
    </article>
  )
}
