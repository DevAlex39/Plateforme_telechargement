import busboy from 'busboy'
import { createWriteStream } from 'fs'
import { rm } from 'fs/promises'
import { join } from 'path'
import type { H3Event } from 'h3'

export interface ParsedUpload {
  fields: Record<string, string>
  file: {
    stockage: string
    nomOriginal: string
    taille: number
    mime: string
  } | null
}

/**
 * Parse une requête multipart/form-data en streamant l'éventuel fichier
 * directement sur le disque (aucun buffering mémoire du fichier).
 * Remplace `readMultipartFormData` qui plante sur les gros fichiers.
 */
export function parseUpload(event: H3Event): Promise<ParsedUpload> {
  const req = event.node.req
  const maxBytes = maxUploadBytes()

  return new Promise<ParsedUpload>((resolve, reject) => {
    let bb: busboy.Busboy
    try {
      bb = busboy({
        headers: req.headers as Record<string, string>,
        limits: { files: 1, fileSize: maxBytes },
      })
    } catch {
      reject(createError({ statusCode: 400, message: 'Requête multipart invalide.' }))
      return
    }

    const fields: Record<string, string> = {}
    let file: ParsedUpload['file'] = null
    let tooBig = false
    let settled = false
    let writing = 0
    let parsed = false

    const fail = (err: unknown) => {
      if (settled) return
      settled = true
      reject(err)
    }

    const maybeDone = () => {
      if (settled || !parsed || writing > 0) return
      if (tooBig) {
        const cfg = useRuntimeConfig()
        return fail(
          createError({ statusCode: 413, message: `Fichier trop volumineux (max ${cfg.maxUploadMb} Mo).` }),
        )
      }
      settled = true
      resolve({ fields, file })
    }

    bb.on('field', (name, val) => {
      fields[name] = val
    })

    bb.on('file', (name, stream, info) => {
      if (name !== 'file' || !info.filename) {
        stream.resume()
        return
      }
      const stockage = makeStorageName(info.filename)
      const dest = join(uploadRoot(), stockage)
      const ws = createWriteStream(dest)
      let size = 0
      writing++

      stream.on('data', (chunk: Buffer) => {
        size += chunk.length
      })
      stream.on('limit', () => {
        // Dépassement de taille : on arrête l'écriture proprement et on
        // consomme le reste du flux pour que busboy termine.
        tooBig = true
        stream.unpipe(ws)
        ws.end()
        stream.resume()
      })
      stream.pipe(ws)

      const finalize = () => {
        writing--
        if (tooBig) {
          rm(dest, { force: true }).catch(() => {})
        } else {
          file = {
            stockage,
            nomOriginal: info.filename,
            taille: size,
            mime: info.mimeType || 'application/octet-stream',
          }
        }
        maybeDone()
      }

      ws.on('error', (e) => {
        if (tooBig) {
          finalize()
          return
        }
        rm(dest, { force: true }).catch(() => {})
        fail(e)
      })
      ws.on('close', finalize)
    })

    bb.on('close', () => {
      parsed = true
      maybeDone()
    })
    bb.on('error', fail)
    req.on('error', fail)
    req.on('aborted', () => fail(createError({ statusCode: 400, message: 'Upload interrompu.' })))

    req.pipe(bb)
  })
}
