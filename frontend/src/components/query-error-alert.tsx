import { AlertCircle, WifiOff } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  applyNotFoundOverride,
  getQueryErrorMeta,
  type QueryErrorMeta,
} from '@/lib/get-query-error'

type QueryErrorAlertProps = {
  error: unknown
  className?: string
  onRetry?: () => void
  /** Replace generic 404 title/body (e.g. post vs user). */
  notFound?: { title: string; description: string }
}

function pickIcon(meta: QueryErrorMeta) {
  if (meta.status === null && meta.title.includes('reach')) {
    return WifiOff
  }
  return AlertCircle
}

export function QueryErrorAlert({
  error,
  className,
  onRetry,
  notFound,
}: QueryErrorAlertProps) {
  const location = useLocation()
  const raw = getQueryErrorMeta(error)
  const meta = applyNotFoundOverride(raw, notFound)
  const Icon = pickIcon(meta)

  return (
    <Alert variant={meta.variant} className={cn('max-w-xl', className)}>
      <Icon className="size-4" />
      <AlertTitle>{meta.title}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{meta.description}</p>
        <div className="flex flex-wrap gap-2">
          {meta.showLoginLink ? (
            <Link
              to="/login"
              state={{ from: location }}
              className={cn(buttonVariants({ size: 'sm', variant: 'secondary' }))}
            >
              Sign in
            </Link>
          ) : null}
          {onRetry ? (
            <Button size="sm" variant="outline" type="button" onClick={() => onRetry()}>
              Try again
            </Button>
          ) : null}
        </div>
      </AlertDescription>
    </Alert>
  )
}
