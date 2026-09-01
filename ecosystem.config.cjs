/**
 * Config PM2 — charge explicitement le .env (le serveur de prod Nuxt/Nitro
 * ne lit PAS .env tout seul, contrairement au mode dev).
 *
 *   pm2 start ecosystem.config.cjs
 *   pm2 restart ecosystem.config.cjs --update-env   # après un git pull
 */
const fs = require('fs')
const path = require('path')

const env = {}
try {
  const raw = fs.readFileSync(path.join(__dirname, '.env'), 'utf-8')
  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    env[key] = val
  }
} catch (e) {
  console.warn('[ecosystem] .env introuvable ou illisible :', e.message)
}

module.exports = {
  apps: [
    {
      name: 'telechargement',
      script: '.output/server/index.mjs',
      cwd: __dirname,
      env,
    },
  ],
}
