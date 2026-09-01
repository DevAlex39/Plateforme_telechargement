export default defineEventHandler((event) => {
  requireAdminSession(event)
  const config = useRuntimeConfig()
  return { ok: true, user: config.adminUser }
})
