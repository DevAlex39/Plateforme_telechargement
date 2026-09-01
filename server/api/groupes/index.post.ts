export default defineEventHandler(async (event) => {
  requireAdminSession(event)
  await initDb()
  const body = await readBody(event)
  const db = getDb()

  const nom = String(body?.nom || '').trim()
  if (!nom) throw createError({ statusCode: 400, message: 'Le nom du groupe est obligatoire.' })

  const result = await db.execute({
    sql: 'INSERT INTO groupes (nom, description) VALUES (?, ?)',
    args: [nom, String(body?.description || '').trim()],
  })

  return { id: Number(result.lastInsertRowid) }
})
