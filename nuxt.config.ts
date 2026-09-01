export default defineNuxtConfig({
  compatibilityDate: '2025-09-01',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  // Ces valeurs sont surchargées au runtime par les variables d'environnement
  // préfixées NUXT_ : NUXT_ADMIN_USER, NUXT_ADMIN_PASSWORD, NUXT_DB_PATH,
  // NUXT_UPLOAD_DIR, NUXT_MAX_UPLOAD_MB, NUXT_PUBLIC_SITE_NAME.
  runtimeConfig: {
    adminUser: 'admin',
    adminPassword: 'admin123',
    dbPath: './data/telechargement.db',
    uploadDir: './data/uploads',
    maxUploadMb: '2000',
    public: {
      siteName: 'AlpaStudio · Téléchargements',
    },
  },
  nitro: {
    // Autorise les gros uploads / téléchargements
    routeRules: {
      '/api/**': { cors: false },
    },
  },
})
