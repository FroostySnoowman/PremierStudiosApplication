import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/lib/api/client'
import * as adminApi from '@/lib/api/admin'

export function AdminUsersPage() {
  const qc = useQueryClient()
  const [userId, setUserId] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (id: string) => adminApi.promoteUser(id),
    onSuccess: (u) => {
      setMessage(`${u.username} is now an admin.`)
      setError(null)
      setUserId('')
      qc.invalidateQueries({ queryKey: ['admin'] })
    },
    onError: (e) => {
      setMessage(null)
      setError(e instanceof ApiError ? e.message : 'Promotion failed')
    },
  })

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin · Users</h1>
        <p className="mt-1 text-muted-foreground">Promote a user by their user ID.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Promote to admin</CardTitle>
          <CardDescription>IDs in the mock dataset look like u-1, u-2, u-admin.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {message ? (
            <Alert>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          ) : null}
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="userId">User ID</Label>
            <Input
              id="userId"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="u-2"
            />
          </div>
          <Button
            type="button"
            disabled={!userId.trim() || mutation.isPending}
            onClick={() => mutation.mutate(userId.trim())}
          >
            {mutation.isPending ? 'Promoting…' : 'Promote'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
