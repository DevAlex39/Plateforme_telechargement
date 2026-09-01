import { rm } from 'fs/promises'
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

  const { fields, file } = await parseUpload(event)

  const root = uploadRoot()
  const cleanupNew = () =>
    file ? rm(join(root, file.stockage), { force: true }).catch(() => {}) : Promise.resolve()

  const titre = (fields.titre || '').trim()
  const description = (fields.description || '').trim()
  const groupeId = Number(fields.groupe_id)

  if (!titre) {
    await cleanupNew()
    throw createError({ statusCode: 400, message: 'Le titre est obligatoire.' })
  }
  if (!groupeId) {
    await cleanupNew()
    throw createError({ statusCode: 400, message: 'Le groupe est obligatoire.' })
  }

  const { rows: g } = await db.execute({ sql: 'SELECT id FROM groupes WHERE id = ?', args: [groupeId] })
  if (!g.length) {
    await cleanupNew()
    throw createError({ statusCode: 400, message: 'Groupe introuvable.' })
  }

  let stockage = current.stockage as string
  let nomOriginal = current.nom_original as string
  let taille = Number(current.taille)
  let mime = current.mime as string

  if (file) {
    // Nouveau fichier fourni : on remplace, puis on supprime l'ancien.
    await rm(join(root, stockage), { force: true }).catch(() => {})
    stockage = file.stockage
    nomOriginal = file.nomOriginal
    taille = file.taille
    mime = file.mime
  }

  await db.execute({
    sql: `UPDATE fichiers SET titre = ?, description = ?, groupe_id = ?,
          stockage = ?, nom_original = ?, taille = ?, mime = ? WHERE id = ?`,
    args: [titre, description, groupeId, stockage, nomOriginal, taille, mime, id],
  })

  return { ok: true }
})
