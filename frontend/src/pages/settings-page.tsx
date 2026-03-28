import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/lib/api/client'
import * as usersApi from '@/lib/api/users'
import { useAuth } from '@/stores/auth-context'

const schema = z.object({
  bio: z.string().max(2000),
  avatarUrl: z.string(),
  theme: z.enum(['light', 'dark', 'system']),
  emailNotifications: z.boolean(),
})

type FormValues = z.infer<typeof schema>

export function SettingsPage() {
  const { user, setUser } = useAuth()
  const qc = useQueryClient()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: user
      ? {
          bio: user.bio,
          avatarUrl: user.avatarUrl ?? '',
          theme: user.preferences.theme,
          emailNotifications: user.preferences.emailNotifications,
        }
      : undefined,
    defaultValues: {
      bio: '',
      avatarUrl: '',
      theme: 'system',
      emailNotifications: true,
    },
  })

  const mutation = useMutation({
    mutationFn: (body: usersApi.UpdateProfileBody) => usersApi.updateMe(body),
    onSuccess: (u) => {
      setUser(u)
      qc.invalidateQueries({ queryKey: ['profile'] })
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        bio: values.bio,
        avatarUrl: values.avatarUrl.trim() || null,
        preferences: {
          theme: values.theme,
          emailNotifications: values.emailNotifications,
        },
      })
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Update failed'
      form.setError('root', { message: msg })
    }
  })

  if (!user) return null

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-muted-foreground">Profile and preferences.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Bio and avatar URL.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            {form.formState.errors.root ? (
              <Alert variant="destructive">
                <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
              </Alert>
            ) : null}
            {mutation.isSuccess ? (
              <Alert>
                <AlertDescription>Saved.</AlertDescription>
              </Alert>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <textarea
                id="bio"
                rows={4}
                className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                {...form.register('bio')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="avatarUrl">Avatar URL</Label>
              <Input id="avatarUrl" type="url" placeholder="https://…" {...form.register('avatarUrl')} />
            </div>
            <div className="space-y-2">
              <Label>Theme</Label>
              <select
                className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                {...form.register('theme')}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="emailNotif"
                checked={form.watch('emailNotifications')}
                onChange={(e) => form.setValue('emailNotifications', e.target.checked)}
              />
              <Label htmlFor="emailNotif" className="font-normal">
                Email notifications
              </Label>
            </div>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
