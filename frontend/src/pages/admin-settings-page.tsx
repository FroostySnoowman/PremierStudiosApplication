import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { QueryErrorAlert } from '@/components/query-error-alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/lib/api/client'
import * as adminApi from '@/lib/api/admin'

export function AdminSettingsPage() {
  const qc = useQueryClient()
  const { data, isLoading, isError, error: queryError, refetch } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => adminApi.getAdminSettings(),
  })
  const [draft, setDraft] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const maxValue =
    draft ?? (data !== undefined ? String(data.maxPostsPerUser) : '')

  const mutation = useMutation({
    mutationFn: (n: number) => adminApi.patchAdminSettings({ maxPostsPerUser: n }),
    onSuccess: () => {
      setSaveError(null)
      setDraft(null)
      qc.invalidateQueries({ queryKey: ['admin', 'settings'] })
    },
    onError: (e) => {
      setSaveError(e instanceof ApiError ? e.message : 'Save failed')
    },
  })

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin · Settings</h1>
        <p className="mt-1 text-muted-foreground">Platform limits.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Max posts per user</CardTitle>
          <CardDescription>Applies to new post creation.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isError ? (
            <QueryErrorAlert error={queryError} onRetry={() => void refetch()} />
          ) : null}
          {saveError ? (
            <Alert variant="destructive">
              <AlertDescription>{saveError}</AlertDescription>
            </Alert>
          ) : null}
          {isLoading ? (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading settings…
            </p>
          ) : !isError ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="max">Maximum</Label>
                <Input
                  id="max"
                  type="number"
                  min={1}
                  value={maxValue}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </div>
              <Button
                type="button"
                onClick={() => mutation.mutate(Number(maxValue))}
                disabled={mutation.isPending}
              >
                {mutation.isPending ? 'Saving…' : 'Save'}
              </Button>
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
