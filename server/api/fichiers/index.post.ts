import { writeFile } from 'fs/promises'
import { join } from 'path'

export default defineEventHandler(async (event) => {
  requireAdminSession(event)
  await initDb()
  const db = getDb()

  const form = await readMultipartFormData(event)
  if (!form) throw createError({ statusCode: 400, message: 'Aucune donnée reçue.' })

  const field = (name: string) =>
    form.find((f) => f.name === name && !f.filename)?.data?.toString('utf-8').trim() || ''
  const fileField = form.find((f) => f.name === 'file' && f.filename)

  const titre = field('titre')
  const description = field('description')
  const groupeId = Number(field('groupe_id'))

  if (!titre) throw createError({ statusCode: 400, message: 'Le titre est obligatoire.' })
  if (!groupeId) throw createError({ statusCode: 400, message: 'Le groupe est obligatoire.' })
  if (!fileField?.data?.length) throw createError({ statusCode: 400, message: 'Le fichier est obligatoire.' })
  if (fileField.data.length > maxUploadBytes()) {
    const config = useRuntimeConfig()
    throw createError({ statusCode: 413, message: `Fichier trop volumineux (max ${config.maxUploadMb} Mo).` })
  }

  const { rows: g } = await db.execute({ sql: 'SELECT id FROM groupes WHERE id = ?', args: [groupeId] })
  if (!g.length) throw createError({ statusCode: 400, message: 'Groupe introuvable.' })

  const original = fileField.filename || 'fichier'
  const stockage = makeStorageName(original)
  await writeFile(join(uploadRoot(), stockage), fileField.data)

  const result = await db.execute({
    sql: `INSERT INTO fichiers (titre, description, stockage, nom_original, taille, mime, groupe_id)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      titre,
      description,
      stockage,
      original,
      fileField.data.length,
      fileField.type || 'application/octet-stream',
      groupeId,
    ],
  })

  return { id: Number(result.lastInsertRowid) }
})
