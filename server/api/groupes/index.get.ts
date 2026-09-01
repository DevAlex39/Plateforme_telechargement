export default defineEventHandler(async () => {
  await initDb()
  const db = getDb()
  const { rows } = await db.execute(`
    SELECT g.id, g.nom, g.description, g.created_at,
           COUNT(f.id) AS nb_fichiers,
           COALESCE(SUM(f.taille), 0) AS taille_totale
    FROM groupes g
    LEFT JOIN fichiers f ON f.groupe_id = g.id
    GROUP BY g.id
    ORDER BY g.nom COLLATE NOCASE
  `)
  return rows
})
