import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import * as apiAuth from '@/lib/api/auth'

const schema = z.object({
  password: z.string().min(8, 'At least 8 characters'),
})

type FormValues = z.infer<typeof schema>

export function ResetPasswordPage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
  })

  const mutation = useMutation({
    mutationFn: (password: string) =>
      apiAuth.resetPassword({ token: token ?? '', password }),
    onSuccess: () => navigate('/login', { replace: true }),
  })

  const onSubmit = form.handleSubmit(async (values) => {
    if (!token) {
      form.setError('root', { message: 'Missing reset token in URL.' })
      return
    }
    try {
      await mutation.mutateAsync(values.password)
    } catch {
      form.setError('root', { message: 'Invalid or expired token.' })
    }
  })

  if (!token) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Invalid reset link.</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>New password</CardTitle>
          <CardDescription>Enter a new password for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            {form.formState.errors.root ? (
              <Alert variant="destructive">
                <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
              </Alert>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <Input id="password" type="password" autoComplete="new-password" {...form.register('password')} />
            </div>
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Update password'}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              <Link to="/login" className="underline underline-offset-4">
                Back to login
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
