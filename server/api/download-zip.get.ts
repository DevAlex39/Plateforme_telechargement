import archiver from 'archiver'
import { existsSync } from 'fs'
import { join } from 'path'

export default defineEventHandler(async (event) => {
  await initDb()
  const db = getDb()
  const query = getQuery(event)

  const ids = String(query.ids || '')
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0)
  const groupeId = Number(query.groupe || 0)

  let rows: any[] = []
  if (ids.length) {
    const placeholders = ids.map(() => '?').join(',')
    const res = await db.execute({
      sql: `SELECT f.stockage, f.nom_original, g.nom AS groupe_nom
            FROM fichiers f JOIN groupes g ON g.id = f.groupe_id
            WHERE f.id IN (${placeholders})`,
      args: ids,
    })
    rows = res.rows as any[]
  } else if (groupeId) {
    const res = await db.execute({
      sql: `SELECT f.stockage, f.nom_original, g.nom AS groupe_nom
            FROM fichiers f JOIN groupes g ON g.id = f.groupe_id
            WHERE f.groupe_id = ?`,
      args: [groupeId],
    })
    rows = res.rows as any[]
  }

  if (!rows.length) throw createError({ statusCode: 400, message: 'Aucun fichier à télécharger.' })

  const root = uploadRoot()
  const stamp = new Date().toISOString().slice(0, 10)
  const zipName = safeDownloadName(`telechargement_${stamp}.zip`)

  setHeader(event, 'Content-Type', 'application/zip')
  setHeader(
    event,
    'Content-Disposition',
    `attachment; filename="${zipName}"; filename*=UTF-8''${encodeURIComponent(zipName)}`,
  )

  const archive = archiver('zip', { zlib: { level: 6 } })
  const res = event.node.res
  archive.on('error', (err) => {
    res.destroy(err)
  })
  archive.pipe(res)

  const multiGroup = new Set(rows.map((r) => r.groupe_nom)).size > 1
  const used = new Set<string>()

  for (const r of rows) {
    const path = join(root, String(r.stockage))
    if (!existsSync(path)) continue
    const folder = multiGroup ? sanitize(String(r.groupe_nom)) + '/' : ''
    let name = folder + sanitize(String(r.nom_original))
    let i = 1
    while (used.has(name.toLowerCase())) {
      name = folder + sanitize(withSuffix(String(r.nom_original), i++))
    }
    used.add(name.toLowerCase())
    archive.file(path, { name })
  }

  await archive.finalize()
  return
})

function sanitize(name: string) {
  return name.replace(/[\\/:*?"<>|\r\n]/g, '_').trim() || 'fichier'
}
function withSuffix(name: string, i: number) {
  const m = name.match(/^(.*?)(\.[a-z0-9]+)?$/i)
  return `${m?.[1] || name} (${i})${m?.[2] || ''}`
}
