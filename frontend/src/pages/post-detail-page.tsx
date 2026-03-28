import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { HtmlPreview } from '@/components/html-preview'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import * as postsApi from '@/lib/api/posts'
import { useAuth } from '@/stores/auth-context'

export function PostDetailPage() {
  const { postId } = useParams<{ postId: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [shareOpen, setShareOpen] = useState(false)
  const [shareUrl, setShareUrl] = useState('')

  const { data: post, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['post', postId],
    queryFn: () => postsApi.getPost(postId!),
    enabled: !!postId,
  })

  const shareMutation = useMutation({
    mutationFn: () => postsApi.createShareLink(postId!),
    onSuccess: (res) => {
      setShareUrl(res.url)
      setShareOpen(true)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => postsApi.deletePost(postId!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] })
      navigate('/my-posts')
    },
  })

  if (!postId) return null
  if (isLoading) {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Loading post…
      </p>
    )
  }
  if (isError || !post) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6">
          {isError ? (
            <QueryErrorAlert
              error={error}
              onRetry={() => void refetch()}
              notFound={{
                title: 'Post unavailable',
                description:
                  'This post does not exist, or you do not have permission to view it.',
              }}
            />
          ) : (
            <p className="text-muted-foreground">Could not load this post.</p>
          )}
          <Link
            to="/"
            className={cn(buttonVariants({ variant: 'link' }), 'h-auto px-0')}
          >
            Back home
          </Link>
        </CardContent>
      </Card>
    )
  }

  const isOwner = user?.id === post.authorId

  return (
    <article className="space-y-6">
      {post.coverImageUrl ? (
        <div className="overflow-hidden rounded-lg border bg-muted">
          <img src={post.coverImageUrl} alt="" className="max-h-80 w-full object-cover" />
        </div>
      ) : null}
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
          <Badge variant={post.visibility === 'public' ? 'secondary' : 'outline'}>
            {post.visibility}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-1">
          {post.tags.map((t) => (
            <Badge key={t} variant="outline">
              {t}
            </Badge>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Updated {new Date(post.updatedAt).toLocaleString()}
        </p>
      </header>
      <HtmlPreview
        className="prose prose-neutral dark:prose-invert max-w-none text-left"
        html={post.contentHtml}
      />
      {user && isOwner ? (
        <div className="flex flex-wrap gap-2 border-t pt-6">
          <Link
            to={`/posts/${post.id}/edit`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Edit
          </Link>
          <Button
            variant="outline"
            onClick={() => shareMutation.mutate()}
            disabled={shareMutation.isPending}
          >
            Share link
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (confirm('Delete this post permanently?')) deleteMutation.mutate()
            }}
            disabled={deleteMutation.isPending}
          >
            Delete
          </Button>
        </div>
      ) : null}

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Temporary link</DialogTitle>
            <DialogDescription>
              Anyone with this link can view the post until it expires.
            </DialogDescription>
          </DialogHeader>
          <Input readOnly value={shareUrl} className="font-mono text-xs" />
          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(shareUrl)
              }}
            >
              Copy
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  )
}
