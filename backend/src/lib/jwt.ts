import { SignJWT, jwtVerify } from 'jose'
import type { Env } from '../types/env'

export async function signUserToken(
  env: Env,
  userId: string,
  rememberMe: boolean,
): Promise<string> {
  const secret = new TextEncoder().encode(env.JWT_SECRET)
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(rememberMe ? '30d' : '1d')
    .sign(secret)
}

export async function verifyUserToken(env: Env, token: string): Promise<string | null> {
  try {
    const secret = new TextEncoder().encode(env.JWT_SECRET)
    const { payload } = await jwtVerify(token, secret)
    const sub = payload.sub
    return typeof sub === 'string' ? sub : null
  } catch {
    return null
  }
}
