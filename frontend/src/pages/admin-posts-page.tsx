import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { HtmlPreview } from '@/components/html-preview'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import * as adminApi from '@/lib/api/admin'
import type { Post, PostVisibility } from '@/lib/api/types'

export function AdminPostsPage() {
  const qc = useQueryClient()
  const [filter, setFilter] = useState<'all' | PostVisibility>('all')
  const [editing, setEditing] = useState<Post | null>(null)
  const [form, setForm] = useState({
    title: '',
    contentHtml: '',
    tags: '',
    coverImageUrl: '',
  })

  const { data: posts, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'posts', filter],
    queryFn: () =>
      adminApi.listAdminPosts({
        visibility: filter === 'all' ? 'all' : filter,
      }),
  })

  const patchMutation = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string
      body: adminApi.AdminPostPatch
    }) => adminApi.patchAdminPost(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'posts'] })
      qc.invalidateQueries({ queryKey: ['posts'] })
      setEditing(null)
    },
  })

  function openEdit(p: Post) {
    setEditing(p)
    setForm({
      title: p.title,
      contentHtml: p.contentHtml,
      tags: p.tags.join(', '),
      coverImageUrl: p.coverImageUrl ?? '',
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin · Posts</h1>
        <p className="mt-1 text-muted-foreground">
          Public posts and private posts that were made private by an admin. User-only private posts
          never appear here (compliance).
        </p>
      </div>
      <Tabs
        value={filter}
        onValueChange={(v) => setFilter(v as typeof filter)}
        className="w-full"
      >
        <TabsList>
          <TabsTrigger value="all">All (eligible)</TabsTrigger>
          <TabsTrigger value="public">Public</TabsTrigger>
          <TabsTrigger value="private">Admin-private</TabsTrigger>
        </TabsList>
      </Tabs>
      {isError ? (
        <QueryErrorAlert error={error} onRetry={() => void refetch()} />
      ) : null}
      {isLoading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading posts…
        </p>
      ) : !isError ? (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Visibility</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts?.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    <Link to={`/posts/${p.id}`} className="hover:underline">
                      {p.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={p.visibility === 'public' ? 'secondary' : 'outline'}>
                        {p.visibility}
                      </Badge>
                      {p.adminMadePrivate ? <Badge variant="destructive">Admin</Badge> : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                      Edit
                    </Button>
                    {p.visibility === 'public' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          patchMutation.mutate({
                            id: p.id,
                            body: { visibility: 'private' },
                          })
                        }
                        disabled={patchMutation.isPending}
                      >
                        Make private
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() =>
                          patchMutation.mutate({
                            id: p.id,
                            body: { visibility: 'public' },
                          })
                        }
                        disabled={patchMutation.isPending}
                      >
                        Publish
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit post (admin)</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Tags</Label>
              <Input
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Cover URL</Label>
              <Input
                value={form.coverImageUrl}
                onChange={(e) => setForm((f) => ({ ...f, coverImageUrl: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>HTML content</Label>
              <Textarea
                rows={10}
                className="font-mono text-sm"
                value={form.contentHtml}
                onChange={(e) => setForm((f) => ({ ...f, contentHtml: e.target.value }))}
              />
            </div>
            <div className="rounded-md border p-3">
              <p className="mb-2 text-xs text-muted-foreground">Preview</p>
              <HtmlPreview
                className="prose prose-neutral dark:prose-invert max-w-none text-left text-sm"
                html={form.contentHtml}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!editing) return
                patchMutation.mutate({
                  id: editing.id,
                  body: {
                    title: form.title,
                    contentHtml: form.contentHtml,
                    tags: form.tags
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                    coverImageUrl: form.coverImageUrl.trim() || null,
                  },
                })
              }}
              disabled={patchMutation.isPending}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
