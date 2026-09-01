import { rm } from 'fs/promises'
import { join } from 'path'

export default defineEventHandler(async (event) => {
  requireAdminSession(event)
  await initDb()
  const db = getDb()

  const { fields, file } = await parseUpload(event)

  const cleanup = () =>
    file ? rm(join(uploadRoot(), file.stockage), { force: true }).catch(() => {}) : Promise.resolve()

  const titre = (fields.titre || '').trim()
  const description = (fields.description || '').trim()
  const groupeId = Number(fields.groupe_id)

  if (!titre) {
    await cleanup()
    throw createError({ statusCode: 400, message: 'Le titre est obligatoire.' })
  }
  if (!groupeId) {
    await cleanup()
    throw createError({ statusCode: 400, message: 'Le groupe est obligatoire.' })
  }
  if (!file) {
    throw createError({ statusCode: 400, message: 'Le fichier est obligatoire.' })
  }

  const { rows: g } = await db.execute({ sql: 'SELECT id FROM groupes WHERE id = ?', args: [groupeId] })
  if (!g.length) {
    await cleanup()
    throw createError({ statusCode: 400, message: 'Groupe introuvable.' })
  }

  const result = await db.execute({
    sql: `INSERT INTO fichiers (titre, description, stockage, nom_original, taille, mime, groupe_id)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [titre, description, file.stockage, file.nomOriginal, file.taille, file.mime, groupeId],
  })

  return { id: Number(result.lastInsertRowid) }
})
