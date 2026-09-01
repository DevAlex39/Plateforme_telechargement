<template>
  <header class="header">
    <div class="container header-inner">
      <NuxtLink to="/" class="brand">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </span>
        <span class="brand-text">{{ siteName }}</span>
      </NuxtLink>

      <nav class="header-nav">
        <template v-if="isLoggedIn">
          <NuxtLink to="/admin" class="btn btn-ghost btn-sm">Gestion</NuxtLink>
          <button class="btn btn-ghost btn-sm" @click="logout">Déconnexion</button>
        </template>
        <NuxtLink v-else to="/admin/login" class="btn btn-primary btn-sm">Connexion</NuxtLink>
      </nav>
    </div>
  </header>
</template>

<script setup lang="ts">
const config = useRuntimeConfig()
const siteName = config.public.siteName
const { isLoggedIn, refresh, logout } = useAuth()

onMounted(refresh)
</script>

<style scoped>
.header {
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 100;
  height: var(--header-h);
  display: flex;
  align-items: center;
  background: rgba(6, 11, 24, 0.82);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border-soft);
}
.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--text);
  font-family: 'Sora', sans-serif;
  font-weight: 600;
  font-size: 0.98rem;
  letter-spacing: -0.01em;
}
.brand:hover { color: var(--text); }
.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px; height: 34px;
  border-radius: 9px;
  background: linear-gradient(150deg, var(--blue), var(--blue-deep));
  color: #fff;
}
.header-nav { display: flex; align-items: center; gap: 0.55rem; }

@media (max-width: 520px) {
  .brand-text { font-size: 0.85rem; }
}
</style>
