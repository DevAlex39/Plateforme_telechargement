export function useAuth() {
  const user = useState<string | null>('admin-user', () => null)
  const ready = useState<boolean>('admin-ready', () => false)

  async function refresh() {
    try {
      const res = await $fetch<{ ok: boolean; user: string }>('/api/admin/me')
      user.value = res.user
    } catch {
      user.value = null
    } finally {
      ready.value = true
    }
  }

  async function logout() {
    await $fetch('/api/admin/logout', { method: 'POST' })
    user.value = null
    await navigateTo('/')
  }

  const isLoggedIn = computed(() => !!user.value)

  return { user, ready, isLoggedIn, refresh, logout }
}
