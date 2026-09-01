import { rm } from 'fs/promises'
import { join } from 'path'

export default defineEventHandler(async (event) => {
  requireAdminSession(event)
  await initDb()
  const db = getDb()
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: 'Identifiant invalide.' })

  const { rows } = await db.execute({ sql: 'SELECT stockage FROM fichiers WHERE id = ?', args: [id] })
  if (!rows.length) throw createError({ statusCode: 404, message: 'Fichier introuvable.' })

  await db.execute({ sql: 'DELETE FROM fichiers WHERE id = ?', args: [id] })
  await rm(join(uploadRoot(), String(rows[0].stockage)), { force: true }).catch(() => {})

  return { ok: true }
})
