export function clientIp(request: Request): string {
  const cf = request.headers.get('CF-Connecting-IP')
  if (cf) return cf.trim()
  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0]?.trim() ?? '127.0.0.1'
  return '127.0.0.1'
}
