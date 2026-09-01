import { writeFile, rm } from 'fs/promises'
import { join } from 'path'

export default defineEventHandler(async (event) => {
  requireAdminSession(event)
  await initDb()
  const db = getDb()
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: 'Identifiant invalide.' })

  const { rows } = await db.execute({ sql: 'SELECT * FROM fichiers WHERE id = ?', args: [id] })
  if (!rows.length) throw createError({ statusCode: 404, message: 'Fichier introuvable.' })
  const current = rows[0] as any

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

  const { rows: g } = await db.execute({ sql: 'SELECT id FROM groupes WHERE id = ?', args: [groupeId] })
  if (!g.length) throw createError({ statusCode: 400, message: 'Groupe introuvable.' })

  let stockage = current.stockage as string
  let nomOriginal = current.nom_original as string
  let taille = Number(current.taille)
  let mime = current.mime as string

  if (fileField?.data?.length) {
    if (fileField.data.length > maxUploadBytes()) {
      const config = useRuntimeConfig()
      throw createError({ statusCode: 413, message: `Fichier trop volumineux (max ${config.maxUploadMb} Mo).` })
    }
    const root = uploadRoot()
    const newStockage = makeStorageName(fileField.filename || 'fichier')
    await writeFile(join(root, newStockage), fileField.data)
    await rm(join(root, stockage), { force: true }).catch(() => {})
    stockage = newStockage
    nomOriginal = fileField.filename || 'fichier'
    taille = fileField.data.length
    mime = fileField.type || 'application/octet-stream'
  }

  await db.execute({
    sql: `UPDATE fichiers SET titre = ?, description = ?, groupe_id = ?,
          stockage = ?, nom_original = ?, taille = ?, mime = ? WHERE id = ?`,
    args: [titre, description, groupeId, stockage, nomOriginal, taille, mime, id],
  })

  return { ok: true }
})
