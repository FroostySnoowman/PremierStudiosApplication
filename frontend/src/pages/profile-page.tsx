import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PostCard } from '@/components/post-card'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'
import * as usersApi from '@/lib/api/users'

export function ProfilePage() {
  const { username } = useParams<{ username: string }>()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['profile', username],
    queryFn: () => usersApi.getProfileByUsername(username!),
    enabled: !!username,
  })

  if (!username) return null
  if (isLoading) {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Loading profile…
      </p>
    )
  }
  if (isError) {
    return (
      <QueryErrorAlert
        error={error}
        onRetry={() => void refetch()}
        notFound={{
          title: 'User not found',
          description: 'There is no public profile for this username.',
        }}
      />
    )
  }
  if (!data) {
    return <p className="text-muted-foreground">Could not load this profile.</p>
  }

  const { user, posts } = data
  const initial = user.username.slice(0, 2).toUpperCase()

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-start">
          <Avatar className="h-20 w-20">
            {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
            <AvatarFallback>{initial}</AvatarFallback>
          </Avatar>
          <div className="text-left">
            <h1 className="text-2xl font-semibold tracking-tight">{user.username}</h1>
            <p className="mt-2 whitespace-pre-wrap text-muted-foreground">
              {user.bio || 'No bio yet.'}
            </p>
          </div>
        </CardContent>
      </Card>
      <div>
        <h2 className="text-lg font-medium">Public posts</h2>
        {posts.length ? (
          <ul className="mt-4 grid gap-6 sm:grid-cols-2">
            {posts.map((post) => (
              <li key={post.id}>
                <PostCard post={post} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-muted-foreground">No public posts.</p>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        <Link to="/" className="underline">
          Back home
        </Link>
      </p>
    </div>
  )
}
