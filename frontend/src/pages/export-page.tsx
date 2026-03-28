import { useQuery } from '@tanstack/react-query'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Post } from '@/lib/api/types'
import * as postsApi from '@/lib/api/posts'

function download(filename: string, mime: string, body: string) {
  const blob = new Blob([body], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function postsToCsv(posts: Post[]) {
  const headers = ['id', 'title', 'visibility', 'tags', 'coverImageUrl', 'createdAt', 'updatedAt', 'contentHtml']
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
  const rows = posts.map((p) =>
    [
      p.id,
      p.title,
      p.visibility,
      p.tags.join(';'),
      p.coverImageUrl ?? '',
      p.createdAt,
      p.updatedAt,
      p.contentHtml,
    ].map((c) => esc(String(c))).join(','),
  )
  return [headers.join(','), ...rows].join('\n')
}

export function ExportPage() {
  const { data: posts, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['posts', 'mine'],
    queryFn: () => postsApi.listMyPosts(),
  })

  const count = posts?.length ?? 0
  const canExport = !isLoading && !isError && count > 0

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Export my posts</h1>
        <p className="mt-1 text-muted-foreground">
          Download all posts you authored as JSON or CSV.
        </p>
      </div>
      {isError ? (
        <QueryErrorAlert error={error} onRetry={() => void refetch()} />
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Download</CardTitle>
          <CardDescription>
            {isLoading
              ? 'Loading your posts…'
              : isError
                ? 'Fix the error above to load posts for export.'
                : count === 0
                  ? 'You have no posts to export yet. Write a post first, then return here.'
                  : `${count} post${count === 1 ? '' : 's'} ready to download.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!canExport}
            onClick={() => {
              if (!posts?.length) return
              download('my-posts.json', 'application/json', JSON.stringify(posts, null, 2))
            }}
          >
            JSON
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!canExport}
            onClick={() => {
              if (!posts?.length) return
              download('my-posts.csv', 'text/csv;charset=utf-8', postsToCsv(posts))
            }}
          >
            CSV
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
