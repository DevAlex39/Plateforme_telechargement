import { createClient } from '@libsql/client'
import { mkdirSync } from 'fs'
import { dirname, resolve } from 'path'

let _client: ReturnType<typeof createClient> | null = null
let _initPromise: Promise<void> | null = null

export function getDb() {
  if (_client) return _client

  const config = useRuntimeConfig()
  const dbPath = resolve(config.dbPath as string)
  mkdirSync(dirname(dbPath), { recursive: true })

  _client = createClient({ url: `file:${dbPath}` })
  return _client
}

export function initDb() {
  if (!_initPromise) _initPromise = runInit()
  return _initPromise
}

async function runInit() {
  const db = getDb()
  await db.executeMultiple(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS groupes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS fichiers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titre TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      stockage TEXT NOT NULL,           -- nom du fichier sur le disque
      nom_original TEXT NOT NULL,       -- nom d'origine (pour le téléchargement)
      taille INTEGER NOT NULL DEFAULT 0,
      mime TEXT NOT NULL DEFAULT 'application/octet-stream',
      groupe_id INTEGER NOT NULL REFERENCES groupes(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_fichiers_groupe ON fichiers(groupe_id);
  `)

  await db.execute(`
    INSERT INTO groupes (nom, description)
    SELECT 'Général', 'Fichiers divers'
    WHERE NOT EXISTS (SELECT 1 FROM groupes)
  `)
}
