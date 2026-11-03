import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

const COOKIE = 'admin_session'
const SESSION_TTL_MS = 12 * 60 * 60 * 1000

/*
 * Sessions admin en mémoire : jeton aléatoire → date d'expiration.
 * Chaque connexion a son propre jeton, supprimé à la déconnexion ;
 * un redémarrage du serveur déconnecte simplement l'admin.
 */
const sessions = new Map<string, number>()

function sameText(a: string, b: string) {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())
}

/** Vérifie identifiant + mot de passe en temps constant. Refuse tout si rien n'est configuré. */
export function checkAdminCredentials(user: unknown, password: unknown) {
  const config = useRuntimeConfig()
  const expectedUser = String(config.adminUser || '')
  const expectedPassword = String(config.adminPassword || '')
  if (!expectedUser || !expectedPassword) return false
  if (typeof user !== 'string' || typeof password !== 'string') return false
  const userOk = sameText(user.trim(), expectedUser)
  const passwordOk = sameText(password, expectedPassword)
  return userOk && passwordOk
}

export function createAdminSession(event: H3Event) {
  const now = Date.now()
  for (const [token, exp] of sessions) if (exp <= now) sessions.delete(token)

  const token = randomBytes(32).toString('hex')
  sessions.set(token, now + SESSION_TTL_MS)
  setCookie(event, COOKIE, token, {
    httpOnly: true,
    secure: !import.meta.dev,
    sameSite: 'strict',
    maxAge: SESSION_TTL_MS / 1000,
    path: '/',
  })
}

export function destroyAdminSession(event: H3Event) {
  const token = getCookie(event, COOKIE)
  if (token) sessions.delete(token)
  deleteCookie(event, COOKIE, { path: '/' })
}

export function requireAdminSession(event: H3Event) {
  const token = getCookie(event, COOKIE)
  const exp = token ? sessions.get(token) : undefined
  if (!exp || exp <= Date.now()) {
    if (token) sessions.delete(token)
    throw createError({ statusCode: 401, message: 'Non autorisé.' })
  }
}
