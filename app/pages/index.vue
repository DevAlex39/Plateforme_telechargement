<template>
  <div class="home container">
    <section class="hero">
      <h1>Espace de téléchargement</h1>
      <p class="muted">
        Parcourez les fichiers mis à disposition, classés par groupe.
        Téléchargez-les un par un ou sélectionnez-en plusieurs pour un archive ZIP.
      </p>
    </section>

    <!-- Barre d'outils -->
    <section class="toolbar panel">
      <div class="search">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
        </svg>
        <input
          v-model="q"
          type="search"
          placeholder="Rechercher un groupe ou un fichier…"
        />
      </div>
      <select v-model="groupeFiltre" aria-label="Filtrer par groupe">
        <option value="">Tous les groupes</option>
        <option v-for="g in groupes" :key="g.id" :value="g.id">{{ g.nom }}</option>
      </select>
    </section>

    <!-- Barre de sélection -->
    <transition name="slide">
      <div v-if="selection.size" class="selbar panel">
        <span><strong>{{ selection.size }}</strong> fichier(s) sélectionné(s)</span>
        <div class="selbar-actions">
          <button class="btn btn-ghost btn-sm" @click="clearSelection">Effacer</button>
          <button class="btn btn-primary btn-sm" @click="downloadSelection">
            Télécharger la sélection (ZIP)
          </button>
        </div>
      </div>
    </transition>

    <p v-if="pending" class="state muted">Chargement…</p>
    <p v-else-if="error" class="state err">Impossible de charger les fichiers.</p>
    <p v-else-if="!filteredGroupes.length" class="state muted">
      <template v-if="q || groupeFiltre !== ''">Aucun résultat{{ q ? ` pour « ${q} »` : '' }}.</template>
      <template v-else>Aucun fichier disponible pour le moment.</template>
    </p>

    <!-- Groupes -->
    <section v-for="g in filteredGroupes" :key="g.id" class="group panel">
      <header class="group-head">
        <div>
          <h2>{{ g.nom }}</h2>
          <p v-if="g.description" class="group-desc muted">{{ g.description }}</p>
        </div>
        <div class="group-meta">
          <span class="badge">{{ g.fichiers.length }} fichier(s)</span>
          <button
            class="btn btn-ghost btn-sm"
            :disabled="!g.fichiers.length"
            @click="toggleGroup(g)"
          >
            {{ allSelectedInGroup(g) ? 'Tout désélectionner' : 'Tout sélectionner' }}
          </button>
          <a
            v-if="g.fichiers.length"
            class="btn btn-ghost btn-sm"
            :href="`/api/download-zip?groupe=${g.id}`"
          >
            Télécharger le groupe (ZIP)
          </a>
        </div>
      </header>

      <ul class="files">
        <li v-for="f in g.fichiers" :key="f.id" class="file">
          <label class="file-check">
            <input
              type="checkbox"
              :checked="selection.has(f.id)"
              @change="toggleFile(f.id)"
            />
          </label>
          <div class="file-body">
            <p class="file-title">{{ f.titre }}</p>
            <p v-if="f.description" class="file-desc muted">{{ f.description }}</p>
            <p class="file-sub muted">
              {{ f.nom_original }} · {{ formatSize(f.taille) }}
            </p>
          </div>
          <a class="btn btn-primary btn-sm file-dl" :href="`/api/fichiers/${f.id}/download`">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Télécharger
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { formatSize } from '~/utils/format'

interface Groupe { id: number; nom: string; description: string; nb_fichiers: number }
interface Fichier {
  id: number; titre: string; description: string; nom_original: string
  taille: number; groupe_id: number; groupe_nom: string
}

const { data: groupesData, pending: p1, error: e1 } = await useFetch<Groupe[]>('/api/groupes', { key: 'groupes' })
const { data: fichiersData, pending: p2, error: e2 } = await useFetch<Fichier[]>('/api/fichiers', { key: 'fichiers' })

const pending = computed(() => p1.value || p2.value)
const error = computed(() => e1.value || e2.value)
const groupes = computed(() => groupesData.value || [])

const q = ref('')
const groupeFiltre = ref<number | ''>('')
const selection = reactive(new Set<number>())

const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const filteredGroupes = computed(() => {
  const term = norm(q.value.trim())
  const files = fichiersData.value || []

  return groupes.value
    .filter((g) => groupeFiltre.value === '' || g.id === groupeFiltre.value)
    .map((g) => {
      const groupMatch = !term || norm(g.nom).includes(term)
      let list = files.filter((f) => f.groupe_id === g.id)
      if (term && !groupMatch) {
        list = list.filter((f) => norm(f.titre).includes(term) || norm(f.description).includes(term) || norm(f.nom_original).includes(term))
      }
      return { ...g, fichiers: list }
    })
    .filter((g) => g.fichiers.length > 0 || (!q.value && g.nb_fichiers === 0 && groupeFiltre.value !== ''))
})

function toggleFile(id: number) {
  selection.has(id) ? selection.delete(id) : selection.add(id)
}
function clearSelection() { selection.clear() }

function allSelectedInGroup(g: { fichiers: Fichier[] }) {
  return g.fichiers.length > 0 && g.fichiers.every((f) => selection.has(f.id))
}
function toggleGroup(g: { fichiers: Fichier[] }) {
  const all = allSelectedInGroup(g)
  g.fichiers.forEach((f) => (all ? selection.delete(f.id) : selection.add(f.id)))
}

function downloadSelection() {
  if (!selection.size) return
  const ids = [...selection].join(',')
  window.location.href = `/api/download-zip?ids=${ids}`
}
</script>

<style scoped>
.home { padding-top: 2.5rem; padding-bottom: 4rem; }

.hero { max-width: 640px; margin-bottom: 2rem; }
.hero h1 { font-size: clamp(1.6rem, 4vw, 2.2rem); margin-bottom: 0.6rem; }
.hero p { font-size: 0.98rem; }

.toolbar {
  display: flex;
  gap: 0.8rem;
  padding: 0.9rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}
.search { position: relative; flex: 1; min-width: 220px; display: flex; align-items: center; }
.search svg { position: absolute; left: 0.75rem; color: var(--text-dim); pointer-events: none; }
.search input { padding-left: 2.4rem; }
.toolbar select { max-width: 220px; }

.selbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  border-color: var(--blue) !important;
  flex-wrap: wrap;
}
.selbar-actions { display: flex; gap: 0.5rem; }

.state { text-align: center; padding: 2.5rem 0; }
.state.err { color: var(--danger); }

.group { padding: 1.25rem; margin-bottom: 1.1rem; }
.group-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
  padding-bottom: 0.9rem;
  border-bottom: 1px solid var(--border-soft);
}
.group-head h2 { font-size: 1.15rem; }
.group-desc { font-size: 0.88rem; margin-top: 0.2rem; }
.group-meta { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }

.files { list-style: none; display: flex; flex-direction: column; gap: 0.5rem; }
.file {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.7rem 0.8rem;
  background: var(--bg-2);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-sm);
}
.file-check { display: flex; align-items: center; }
.file-check input { width: 17px; height: 17px; accent-color: var(--blue); cursor: pointer; }
.file-body { flex: 1; min-width: 0; }
.file-title { font-weight: 600; font-size: 0.94rem; color: var(--text); }
.file-desc { font-size: 0.85rem; margin-top: 0.1rem; }
.file-sub { font-size: 0.78rem; margin-top: 0.15rem; word-break: break-all; }
.file-dl { flex-shrink: 0; }

.slide-enter-active, .slide-leave-active { transition: all 0.2s ease; }
.slide-enter-from, .slide-leave-to { opacity: 0; transform: translateY(-6px); }

@media (max-width: 560px) {
  .file { flex-wrap: wrap; }
  .file-dl { width: 100%; }
}
</style>
