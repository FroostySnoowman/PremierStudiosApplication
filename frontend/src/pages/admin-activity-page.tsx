import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { QueryErrorAlert } from '@/components/query-error-alert'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import * as adminApi from '@/lib/api/admin'

export function AdminActivityPage() {
  const { data: logs, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'activity'],
    queryFn: () => adminApi.listActivity(),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin · Activity</h1>
        <p className="mt-1 text-muted-foreground">User actions with IP addresses (as returned by the API).</p>
      </div>
      {isError ? (
        <QueryErrorAlert error={error} onRetry={() => void refetch()} />
      ) : null}
      {isLoading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading activity…
        </p>
      ) : !isError ? (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs?.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-nowrap text-sm">
                    {new Date(l.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell>{l.username ?? l.userId ?? '—'}</TableCell>
                  <TableCell className="font-mono text-xs">{l.action}</TableCell>
                  <TableCell className="font-mono text-xs">{l.ip}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  )
}
