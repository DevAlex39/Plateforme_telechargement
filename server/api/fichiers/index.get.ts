export default defineEventHandler(async () => {
  await initDb()
  const db = getDb()
  const { rows } = await db.execute(`
    SELECT f.id, f.titre, f.description, f.nom_original, f.taille, f.mime,
           f.groupe_id, f.created_at,
           g.nom AS groupe_nom
    FROM fichiers f
    JOIN groupes g ON g.id = f.groupe_id
    ORDER BY f.titre COLLATE NOCASE
  `)
  return rows
})
