# AlpaStudio · Plateforme de téléchargement

Mini serveur de fichiers : un·e admin dépose des fichiers classés par groupes,
les visiteurs les consultent, les recherchent, les filtrent et les téléchargent
(individuellement ou en ZIP).

**Cible de prod :** `telechargement.alpastudio.fr`

## Stack

- Nuxt 4 (Vue 3)
- `@libsql/client` — base SQLite locale (`data/telechargement.db`)
- `archiver` — génération des archives ZIP
- Auth admin : identifiant + mot de passe → cookie `httpOnly` (jeton = hash des identifiants)
- Fichiers stockés hors `public/` (`data/uploads/`), servis via l'API

## Démarrage

```bash
npm install
cp .env.example .env   # puis renseigner ADMIN_USER / ADMIN_PASSWORD
npm run dev
```

## Production (VPS)

Le serveur Nitro (`node .output/server/index.mjs`) **ne lit pas `.env`** tout seul.
On passe par PM2 + `ecosystem.config.cjs` (qui parse `.env` explicitement) :

```bash
npm install
npm run build
pm2 start ecosystem.config.cjs
pm2 save
```

Mise à jour :

```bash
git pull && npm install && npm run build
pm2 restart ecosystem.config.cjs --update-env
```

## Modèle de données

| Table | Champs |
|---|---|
| `groupes` | `nom` (obligatoire), `description` |
| `fichiers` | `titre` (obligatoire), `description`, `stockage`, `nom_original`, `taille`, `mime`, `groupe_id` (obligatoire, `ON DELETE CASCADE`) |

## Pages

- `/` — accueil public : recherche, filtre par groupe, groupes + fichiers,
  téléchargement individuel, sélection multiple → ZIP, ZIP par groupe
- `/admin/login` — connexion
- `/admin` — gestion : CRUD groupes + CRUD fichiers (onglets)

## Règles

- Suppression d'un groupe **non vide** → suppression **en cascade** des fichiers
  (confirmation avec message d'alerte explicite).
- Taille max d'un fichier : `MAX_UPLOAD_MB` (200 Mo par défaut).

## API

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/groupes` | public |
| POST / PUT / DELETE | `/api/groupes` `/api/groupes/:id` | admin |
| GET | `/api/fichiers` | public |
| POST / PUT / DELETE | `/api/fichiers` `/api/fichiers/:id` | admin (multipart) |
| GET | `/api/fichiers/:id/download` | public |
| GET | `/api/download-zip?ids=1,2` ou `?groupe=1` | public |
| POST | `/api/admin/login` · `/api/admin/logout` · GET `/api/admin/me` | — |
