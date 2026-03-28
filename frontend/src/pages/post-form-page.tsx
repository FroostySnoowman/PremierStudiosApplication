import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import { HtmlPreview } from '@/components/html-preview'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/lib/api/client'
import * as postsApi from '@/lib/api/posts'
import type { PostVisibility } from '@/lib/api/types'

const schema = z.object({
  title: z.string().min(1, 'Required'),
  contentHtml: z.string(),
  tags: z.string(),
  coverImageUrl: z.string(),
  visibility: z.enum(['public', 'private']),
})

type FormValues = z.infer<typeof schema>

function parseTags(s: string) {
  return s
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
}

export function PostFormPage() {
  const { postId } = useParams<{ postId: string }>()
  const isEdit = Boolean(postId)
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: existing, isLoading } = useQuery({
    queryKey: ['post', postId],
    queryFn: () => postsApi.getPost(postId!),
    enabled: isEdit,
  })

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: existing
      ? {
          title: existing.title,
          contentHtml: existing.contentHtml,
          tags: existing.tags.join(', '),
          coverImageUrl: existing.coverImageUrl ?? '',
          visibility: existing.visibility,
        }
      : undefined,
    defaultValues: {
      title: '',
      contentHtml: '<p></p>',
      tags: '',
      coverImageUrl: '',
      visibility: 'public',
    },
  })

  const createMutation = useMutation({
    mutationFn: (body: postsApi.PostPayload) => postsApi.createPost(body),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['posts'] })
      navigate(`/posts/${p.id}`)
    },
  })

  const updateMutation = useMutation({
    mutationFn: (body: postsApi.PostPayload) => postsApi.updatePost(postId!, body),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['posts'] })
      qc.setQueryData(['post', p.id], p)
      navigate(`/posts/${p.id}`)
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    const payload: postsApi.PostPayload = {
      title: values.title,
      contentHtml: values.contentHtml,
      tags: parseTags(values.tags),
      coverImageUrl: values.coverImageUrl.trim() || null,
      visibility: values.visibility as PostVisibility,
    }
    try {
      if (isEdit) await updateMutation.mutateAsync(payload)
      else await createMutation.mutateAsync(payload)
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Save failed'
      form.setError('root', { message: msg })
    }
  })

  if (isEdit && isLoading) {
    return <p className="text-muted-foreground">Loading post…</p>
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {isEdit ? 'Edit post' : 'New post'}
        </h1>
        <Link
          to={isEdit ? `/posts/${postId}` : '/my-posts'}
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
        >
          Cancel
        </Link>
      </div>
      <form onSubmit={onSubmit} className="space-y-6">
        {form.formState.errors.root ? (
          <Alert variant="destructive">
            <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
          </Alert>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" {...form.register('title')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tags">Tags (comma-separated)</Label>
            <Input id="tags" placeholder="news, tutorial" {...form.register('tags')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cover">Cover image URL</Label>
            <Input id="cover" type="url" placeholder="https://…" {...form.register('coverImageUrl')} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Visibility</Label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" value="public" {...form.register('visibility')} />
                Public
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" value="private" {...form.register('visibility')} />
                Private
              </label>
            </div>
          </div>
        </div>
        <Tabs defaultValue="edit">
          <TabsList>
            <TabsTrigger value="edit">HTML</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>
          <TabsContent value="edit" className="mt-4">
            <Label htmlFor="content" className="sr-only">
              Content (HTML)
            </Label>
            <Textarea
              id="content"
              rows={16}
              className="font-mono text-sm"
              {...form.register('contentHtml')}
            />
          </TabsContent>
          <TabsContent value="preview" className="mt-4 rounded-md border p-4 text-left">
            <HtmlPreview
              className="prose prose-neutral dark:prose-invert max-w-none"
              html={form.watch('contentHtml')}
            />
          </TabsContent>
        </Tabs>
        <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
          {createMutation.isPending || updateMutation.isPending ? 'Saving…' : 'Save'}
        </Button>
      </form>
    </div>
  )
}
