import { rm } from 'fs/promises'
import { join } from 'path'

export default defineEventHandler(async (event) => {
  requireAdminSession(event)
  await initDb()
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: 'Identifiant invalide.' })

  const db = getDb()
  const root = uploadRoot()

  // Récupère les fichiers du groupe pour supprimer aussi les fichiers physiques.
  const { rows } = await db.execute({
    sql: 'SELECT stockage FROM fichiers WHERE groupe_id = ?',
    args: [id],
  })

  // Suppression en base (ON DELETE CASCADE retire les fichiers liés).
  await db.execute({ sql: 'DELETE FROM groupes WHERE id = ?', args: [id] })

  // Suppression des fichiers physiques (best effort).
  await Promise.all(
    rows.map((r) => rm(join(root, String(r.stockage)), { force: true }).catch(() => {})),
  )

  return { ok: true, fichiers_supprimes: rows.length }
})
