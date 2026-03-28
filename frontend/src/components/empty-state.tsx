import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type EmptyStateProps = {
  icon?: LucideIcon
  title: string
  description?: string
  children?: ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-dashed bg-muted/30 px-6 py-10 text-center',
        className,
      )}
    >
      {Icon ? (
        <Icon className="mx-auto size-10 text-muted-foreground" aria-hidden />
      ) : null}
      <h2 className="mt-3 text-base font-medium text-foreground">{title}</h2>
      {description ? (
        <p className="mt-1 text-sm text-muted-foreground text-balance">{description}</p>
      ) : null}
      {children ? <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  )
}
