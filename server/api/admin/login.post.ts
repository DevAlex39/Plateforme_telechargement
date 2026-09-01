export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const config = useRuntimeConfig()

  const user = String(body?.user || '').trim()
  const password = String(body?.password || '')

  if (user !== config.adminUser || password !== config.adminPassword) {
    throw createError({ statusCode: 401, message: 'Identifiant ou mot de passe incorrect.' })
  }

  setCookie(event, 'admin_session', sessionToken(), {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 12,
    path: '/',
  })

  return { ok: true }
})
