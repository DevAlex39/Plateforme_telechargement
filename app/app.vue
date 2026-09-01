<template>
  <div class="app-root">
    <NuxtRouteAnnouncer />
    <AppHeader v-if="!isAdminLogin" />
    <main>
      <NuxtPage />
    </main>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const config = useRuntimeConfig()
const isAdminLogin = computed(() => route.path === '/admin/login')

useHead({
  title: config.public.siteName,
  htmlAttrs: { lang: 'fr' },
})
</script>

<style scoped>
.app-root { min-height: 100vh; display: flex; flex-direction: column; }
main { flex: 1; padding-top: var(--header-h); }
</style>
