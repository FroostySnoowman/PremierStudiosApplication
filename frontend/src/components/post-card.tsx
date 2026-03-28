import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Post } from '@/lib/api/types'

interface PostCardProps {
  post: Post
  showVisibility?: boolean
}

export function PostCard({ post, showVisibility }: PostCardProps) {
  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      {post.coverImageUrl ? (
        <div className="aspect-[2/1] w-full overflow-hidden bg-muted">
          <img
            src={post.coverImageUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-lg">
            <Link to={`/posts/${post.id}`} className="hover:underline">
              {post.title}
            </Link>
          </CardTitle>
          {showVisibility ? (
            <Badge variant={post.visibility === 'public' ? 'secondary' : 'outline'}>
              {post.visibility}
            </Badge>
          ) : null}
          {post.adminMadePrivate ? (
            <Badge variant="destructive">Admin moderated</Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1">
          {post.tags.map((t) => (
            <Badge key={t} variant="outline" className="font-normal">
              {t}
            </Badge>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {post.contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}
        </p>
      </CardContent>
    </Card>
  )
}
