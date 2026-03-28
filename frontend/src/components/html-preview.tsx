import DOMPurify from 'dompurify'
import { useMemo } from 'react'

interface HtmlPreviewProps {
  html: string
  className?: string
}

export function HtmlPreview({ html, className }: HtmlPreviewProps) {
  const safe = useMemo(
    () => DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }),
    [html],
  )
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  )
}
