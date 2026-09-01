<template>
  <div class="login-wrap">
    <form class="modal login-card" @submit.prevent="submit">
      <NuxtLink to="/" class="back muted">← Retour au site</NuxtLink>
      <h3>Connexion administrateur</h3>

      <div class="field">
        <label>Identifiant</label>
        <input v-model="user" type="text" autocomplete="username" autofocus />
      </div>
      <div class="field">
        <label>Mot de passe</label>
        <input v-model="password" type="password" autocomplete="current-password" />
      </div>

      <p v-if="err" class="toast err" style="position: static; max-width: none; margin-bottom: 0.8rem;">
        {{ err }}
      </p>

      <button class="btn btn-primary btn-block" type="submit" :disabled="loading">
        <span v-if="loading" class="spinner" /> Se connecter
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
const user = ref('')
const password = ref('')
const err = ref('')
const loading = ref(false)

const { refresh } = useAuth()

async function submit() {
  err.value = ''
  loading.value = true
  try {
    await $fetch('/api/admin/login', {
      method: 'POST',
      body: { user: user.value, password: password.value },
    })
    await refresh()
    await navigateTo('/admin')
  } catch (e: any) {
    err.value = e?.data?.message || 'Connexion impossible.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
}
.login-card { max-width: 380px; }
.back { display: inline-block; font-size: 0.82rem; margin-bottom: 1rem; }
</style>
