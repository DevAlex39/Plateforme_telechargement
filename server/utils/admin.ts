import { createHash } from 'crypto'

/** Jeton de session = hash(user:password) — invalidé si les identifiants changent. */
export function sessionToken() {
  const config = useRuntimeConfig()
  return createHash('sha256')
    .update(`${config.adminUser}:${config.adminPassword}`)
    .digest('hex')
}

export function requireAdminSession(event: any) {
  const cookie = getCookie(event, 'admin_session')
  if (!cookie || cookie !== sessionToken()) {
    throw createError({ statusCode: 401, message: 'Non autorisé.' })
  }
}
