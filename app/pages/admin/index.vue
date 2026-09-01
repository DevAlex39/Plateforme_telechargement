<template>
  <div class="admin container">
    <header class="admin-head">
      <div>
        <h1>Gestion des fichiers</h1>
        <p class="muted">Connecté en tant que <strong>{{ user }}</strong></p>
      </div>
      <div class="admin-head-actions">
        <NuxtLink to="/" class="btn btn-ghost btn-sm">Voir le site</NuxtLink>
        <button class="btn btn-ghost btn-sm" @click="logout">Déconnexion</button>
      </div>
    </header>

    <nav class="tabs">
      <button :class="{ active: tab === 'fichiers' }" @click="tab = 'fichiers'">
        Fichiers <span class="badge">{{ fichiers.length }}</span>
      </button>
      <button :class="{ active: tab === 'groupes' }" @click="tab = 'groupes'">
        Groupes <span class="badge">{{ groupes.length }}</span>
      </button>
    </nav>

    <!-- ============ FICHIERS ============ -->
    <section v-show="tab === 'fichiers'">
      <div class="section-bar">
        <input v-model="fq" type="search" placeholder="Rechercher un fichier…" class="section-search" />
        <button class="btn btn-primary btn-sm" :disabled="!groupes.length" @click="openFichier()">
          + Ajouter un fichier
        </button>
      </div>
      <p v-if="!groupes.length" class="empty muted">Créez d'abord un groupe pour pouvoir ajouter des fichiers.</p>
      <p v-else-if="!filteredFichiers.length" class="empty muted">Aucun fichier.</p>

      <ul v-else class="rows">
        <li v-for="f in filteredFichiers" :key="f.id" class="row panel">
          <div class="row-main">
            <p class="row-title">{{ f.titre }}</p>
            <p v-if="f.description" class="row-desc muted">{{ f.description }}</p>
            <p class="row-sub muted">
              <span class="badge">{{ f.groupe_nom }}</span>
              {{ f.nom_original }} · {{ formatSize(f.taille) }} · {{ formatDate(f.created_at) }}
            </p>
          </div>
          <div class="row-actions">
            <a class="btn btn-ghost btn-sm" :href="`/api/fichiers/${f.id}/download`">Télécharger</a>
            <button class="btn btn-ghost btn-sm" @click="openFichier(f)">Modifier</button>
            <button class="btn btn-danger btn-sm" @click="askDelete('fichier', f)">Supprimer</button>
          </div>
        </li>
      </ul>
    </section>

    <!-- ============ GROUPES ============ -->
    <section v-show="tab === 'groupes'">
      <div class="section-bar">
        <input v-model="gq" type="search" placeholder="Rechercher un groupe…" class="section-search" />
        <button class="btn btn-primary btn-sm" @click="openGroupe()">+ Ajouter un groupe</button>
      </div>
      <p v-if="!filteredGroupes.length" class="empty muted">Aucun groupe.</p>

      <ul v-else class="rows">
        <li v-for="g in filteredGroupes" :key="g.id" class="row panel">
          <div class="row-main">
            <p class="row-title">{{ g.nom }}</p>
            <p v-if="g.description" class="row-desc muted">{{ g.description }}</p>
            <p class="row-sub muted">
              {{ g.nb_fichiers }} fichier(s) · {{ formatSize(g.taille_totale) }}
            </p>
          </div>
          <div class="row-actions">
            <button class="btn btn-ghost btn-sm" @click="openGroupe(g)">Modifier</button>
            <button class="btn btn-danger btn-sm" @click="askDelete('groupe', g)">Supprimer</button>
          </div>
        </li>
      </ul>
    </section>

    <!-- ============ MODALE FICHIER ============ -->
    <div v-if="fModal" class="overlay" @click.self="fModal = false">
      <form class="modal" @submit.prevent="saveFichier">
        <h3>{{ fForm.id ? 'Modifier le fichier' : 'Ajouter un fichier' }}</h3>

        <div class="field">
          <label>Titre <span class="req">*</span></label>
          <input v-model="fForm.titre" type="text" required />
        </div>
        <div class="field">
          <label>Description</label>
          <textarea v-model="fForm.description" />
        </div>
        <div class="field">
          <label>Groupe <span class="req">*</span></label>
          <select v-model="fForm.groupe_id" required>
            <option value="" disabled>— Choisir un groupe —</option>
            <option v-for="g in groupes" :key="g.id" :value="g.id">{{ g.nom }}</option>
          </select>
        </div>
        <div class="field">
          <label>
            Fichier <span v-if="!fForm.id" class="req">*</span>
          </label>
          <input ref="fileInput" type="file" @change="onFile" />
          <span v-if="fForm.id" class="hint">Laisser vide pour conserver le fichier actuel ({{ fForm.nom_original }}).</span>
          <span v-if="fForm.id && fFile" class="hint">Nouveau fichier : {{ fFile.name }}</span>
        </div>

        <p v-if="fErr" class="toast err" style="position: static; max-width: none; margin: 0;">{{ fErr }}</p>

        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" @click="fModal = false">Annuler</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">
            <span v-if="saving" class="spinner" /> Enregistrer
          </button>
        </div>
      </form>
    </div>

    <!-- ============ MODALE GROUPE ============ -->
    <div v-if="gModal" class="overlay" @click.self="gModal = false">
      <form class="modal" @submit.prevent="saveGroupe">
        <h3>{{ gForm.id ? 'Modifier le groupe' : 'Ajouter un groupe' }}</h3>
        <div class="field">
          <label>Nom <span class="req">*</span></label>
          <input v-model="gForm.nom" type="text" required />
        </div>
        <div class="field">
          <label>Description</label>
          <textarea v-model="gForm.description" />
        </div>
        <p v-if="gErr" class="toast err" style="position: static; max-width: none; margin: 0;">{{ gErr }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" @click="gModal = false">Annuler</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">
            <span v-if="saving" class="spinner" /> Enregistrer
          </button>
        </div>
      </form>
    </div>

    <!-- ============ MODALE SUPPRESSION ============ -->
    <div v-if="delTarget" class="overlay" @click.self="delTarget = null">
      <div class="modal">
        <h3>Confirmer la suppression</h3>
        <template v-if="delTarget.type === 'groupe'">
          <p>
            Supprimer le groupe <strong>« {{ delTarget.item.nom }} »</strong> ?
          </p>
          <p v-if="delTarget.item.nb_fichiers" class="toast err" style="position: static; max-width: none; margin: 0.9rem 0 0;">
            ⚠ Attention : ce groupe contient <strong>{{ delTarget.item.nb_fichiers }} fichier(s)</strong>.
            Ils seront <strong>définitivement supprimés</strong> en même temps que le groupe.
          </p>
        </template>
        <p v-else>
          Supprimer le fichier <strong>« {{ delTarget.item.titre }} »</strong> ?
          Cette action est définitive.
        </p>
        <div class="modal-actions">
          <button class="btn btn-ghost" @click="delTarget = null">Annuler</button>
          <button class="btn btn-danger" :disabled="saving" @click="confirmDelete">
            <span v-if="saving" class="spinner" /> Supprimer
          </button>
        </div>
      </div>
    </div>

    <transition name="slide">
      <div v-if="toast" class="toast" :class="toast.kind">{{ toast.msg }}</div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { formatSize, formatDate } from '~/utils/format'

definePageMeta({ middleware: 'admin-auth' })

interface Groupe { id: number; nom: string; description: string; nb_fichiers: number; taille_totale: number }
interface Fichier {
  id: number; titre: string; description: string; nom_original: string
  taille: number; groupe_id: number; groupe_nom: string; created_at: string
}

const { user, logout, refresh } = useAuth()
onMounted(refresh)

const tab = ref<'fichiers' | 'groupes'>('fichiers')

const { data: groupesData, refresh: reloadGroupes } = await useFetch<Groupe[]>('/api/groupes', { key: 'admin-groupes' })
const { data: fichiersData, refresh: reloadFichiers } = await useFetch<Fichier[]>('/api/fichiers', { key: 'admin-fichiers' })
const groupes = computed(() => groupesData.value || [])
const fichiers = computed(() => fichiersData.value || [])

const gq = ref('')
const fq = ref('')
const norm = (s: string) => (s || '').toLowerCase()
const filteredGroupes = computed(() =>
  groupes.value.filter((g) => norm(g.nom).includes(norm(gq.value)) || norm(g.description).includes(norm(gq.value))),
)
const filteredFichiers = computed(() =>
  fichiers.value.filter((f) =>
    norm(f.titre).includes(norm(fq.value)) ||
    norm(f.description).includes(norm(fq.value)) ||
    norm(f.groupe_nom).includes(norm(fq.value)),
  ),
)

const saving = ref(false)
const toast = ref<{ msg: string; kind: 'ok' | 'err' } | null>(null)
function notify(msg: string, kind: 'ok' | 'err' = 'ok') {
  toast.value = { msg, kind }
  setTimeout(() => (toast.value = null), 3200)
}

/* ---------- Groupe ---------- */
const gModal = ref(false)
const gErr = ref('')
const gForm = reactive<{ id: number | null; nom: string; description: string }>({ id: null, nom: '', description: '' })

function openGroupe(g?: Groupe) {
  gErr.value = ''
  Object.assign(gForm, g ? { id: g.id, nom: g.nom, description: g.description } : { id: null, nom: '', description: '' })
  gModal.value = true
}
async function saveGroupe() {
  gErr.value = ''
  saving.value = true
  try {
    if (gForm.id) {
      await $fetch(`/api/groupes/${gForm.id}`, { method: 'PUT', body: { nom: gForm.nom, description: gForm.description } })
    } else {
      await $fetch('/api/groupes', { method: 'POST', body: { nom: gForm.nom, description: gForm.description } })
    }
    gModal.value = false
    await Promise.all([reloadGroupes(), reloadFichiers()])
    notify('Groupe enregistré.')
  } catch (e: any) {
    gErr.value = e?.data?.message || 'Erreur.'
  } finally {
    saving.value = false
  }
}

/* ---------- Fichier ---------- */
const fModal = ref(false)
const fErr = ref('')
const fFile = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const fForm = reactive<{ id: number | null; titre: string; description: string; groupe_id: number | ''; nom_original: string }>({
  id: null, titre: '', description: '', groupe_id: '', nom_original: '',
})

function openFichier(f?: Fichier) {
  fErr.value = ''
  fFile.value = null
  if (fileInput.value) fileInput.value.value = ''
  Object.assign(
    fForm,
    f
      ? { id: f.id, titre: f.titre, description: f.description, groupe_id: f.groupe_id, nom_original: f.nom_original }
      : { id: null, titre: '', description: '', groupe_id: groupes.value[0]?.id ?? '', nom_original: '' },
  )
  fModal.value = true
}
function onFile(e: Event) {
  fFile.value = (e.target as HTMLInputElement).files?.[0] || null
}
async function saveFichier() {
  fErr.value = ''
  if (!fForm.titre.trim()) { fErr.value = 'Le titre est obligatoire.'; return }
  if (!fForm.groupe_id) { fErr.value = 'Le groupe est obligatoire.'; return }
  if (!fForm.id && !fFile.value) { fErr.value = 'Le fichier est obligatoire.'; return }

  saving.value = true
  try {
    const fd = new FormData()
    fd.append('titre', fForm.titre)
    fd.append('description', fForm.description)
    fd.append('groupe_id', String(fForm.groupe_id))
    if (fFile.value) fd.append('file', fFile.value)

    const url = fForm.id ? `/api/fichiers/${fForm.id}` : '/api/fichiers'
    await $fetch(url, { method: fForm.id ? 'PUT' : 'POST', body: fd })
    fModal.value = false
    await Promise.all([reloadFichiers(), reloadGroupes()])
    notify('Fichier enregistré.')
  } catch (e: any) {
    fErr.value = e?.data?.message || 'Erreur lors de l\'envoi.'
  } finally {
    saving.value = false
  }
}

/* ---------- Suppression ---------- */
const delTarget = ref<{ type: 'groupe' | 'fichier'; item: any } | null>(null)
function askDelete(type: 'groupe' | 'fichier', item: any) {
  delTarget.value = { type, item }
}
async function confirmDelete() {
  if (!delTarget.value) return
  const { type, item } = delTarget.value
  saving.value = true
  try {
    await $fetch(`/api/${type === 'groupe' ? 'groupes' : 'fichiers'}/${item.id}`, { method: 'DELETE' })
    delTarget.value = null
    await Promise.all([reloadGroupes(), reloadFichiers()])
    notify(type === 'groupe' ? 'Groupe supprimé.' : 'Fichier supprimé.')
  } catch (e: any) {
    notify(e?.data?.message || 'Suppression impossible.', 'err')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.admin { padding-top: 2.5rem; padding-bottom: 4rem; }
.admin-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.5rem;
}
.admin-head h1 { font-size: 1.5rem; }
.admin-head-actions { display: flex; gap: 0.5rem; }

.tabs { display: flex; gap: 0.3rem; margin-bottom: 1.4rem; border-bottom: 1px solid var(--border); }
.tabs button {
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  color: var(--text-dim);
  font-family: 'Sora', sans-serif;
  font-weight: 600;
  font-size: 0.92rem;
  padding: 0.6rem 0.9rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.tabs button.active { color: var(--text); border-bottom-color: var(--blue); }

.section-bar { display: flex; gap: 0.7rem; margin-bottom: 1.1rem; flex-wrap: wrap; }
.section-search { flex: 1; min-width: 200px; }

.empty { text-align: center; padding: 2.5rem 0; }

.rows { list-style: none; display: flex; flex-direction: column; gap: 0.6rem; }
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 0.9rem 1rem;
  flex-wrap: wrap;
}
.row-main { flex: 1; min-width: 0; }
.row-title { font-weight: 600; font-size: 0.96rem; }
.row-desc { font-size: 0.85rem; margin-top: 0.15rem; }
.row-sub { font-size: 0.78rem; margin-top: 0.3rem; display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
.row-actions { display: flex; gap: 0.4rem; flex-wrap: wrap; }
</style>
