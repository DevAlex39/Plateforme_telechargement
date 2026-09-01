import { createReadStream, existsSync } from 'fs'
import { join } from 'path'

export default defineEventHandler(async (event) => {
  await initDb()
  const db = getDb()
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: 'Identifiant invalide.' })

  const { rows } = await db.execute({
    sql: 'SELECT stockage, nom_original, mime, taille FROM fichiers WHERE id = ?',
    args: [id],
  })
  if (!rows.length) throw createError({ statusCode: 404, message: 'Fichier introuvable.' })

  const f = rows[0] as any
  const path = join(uploadRoot(), String(f.stockage))
  if (!existsSync(path)) throw createError({ statusCode: 410, message: 'Fichier manquant sur le serveur.' })

  const name = safeDownloadName(String(f.nom_original))
  setHeader(event, 'Content-Type', String(f.mime) || 'application/octet-stream')
  setHeader(event, 'Content-Length', String(f.taille))
  setHeader(
    event,
    'Content-Disposition',
    `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
  )
  return sendStream(event, createReadStream(path))
})
