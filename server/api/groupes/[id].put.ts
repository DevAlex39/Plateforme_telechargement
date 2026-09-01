export default defineEventHandler(async (event) => {
  requireAdminSession(event)
  await initDb()
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody(event)
  const db = getDb()

  if (!id) throw createError({ statusCode: 400, message: 'Identifiant invalide.' })
  const nom = String(body?.nom || '').trim()
  if (!nom) throw createError({ statusCode: 400, message: 'Le nom du groupe est obligatoire.' })

  await db.execute({
    sql: 'UPDATE groupes SET nom = ?, description = ? WHERE id = ?',
    args: [nom, String(body?.description || '').trim(), id],
  })

  return { ok: true }
})
