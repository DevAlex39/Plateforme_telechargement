import { mkdirSync } from 'fs'
import { resolve } from 'path'

export function uploadRoot() {
  const config = useRuntimeConfig()
  const dir = resolve(config.uploadDir as string)
  mkdirSync(dir, { recursive: true })
  return dir
}

export function maxUploadBytes() {
  const config = useRuntimeConfig()
  return Number(config.maxUploadMb || 200) * 1024 * 1024
}

/** Nom de stockage unique et sans danger pour le disque. */
export function makeStorageName(originalName: string) {
  const ext = (originalName.match(/\.[a-z0-9]+$/i)?.[0] || '').toLowerCase()
  const rand = Math.random().toString(36).slice(2, 10)
  return `${Date.now()}_${rand}${ext}`
}

/** Nettoie un nom de fichier pour l'en-tête Content-Disposition. */
export function safeDownloadName(name: string) {
  return name.replace(/[\r\n"]/g, '').trim() || 'fichier'
}
