export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/admin/login') return
  // useRequestFetch transmet les cookies pendant le rendu serveur (SSR).
  const request = useRequestFetch()
  try {
    await request('/api/admin/me')
  } catch {
    return navigateTo('/admin/login')
  }
})
