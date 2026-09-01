export default defineNuxtConfig({
  compatibilityDate: '2025-09-01',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    adminUser: process.env.ADMIN_USER || 'admin',
    adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
    dbPath: process.env.DB_PATH || './data/telechargement.db',
    uploadDir: process.env.UPLOAD_DIR || './data/uploads',
    maxUploadMb: process.env.MAX_UPLOAD_MB || '200',
    public: {
      siteName: process.env.SITE_NAME || 'AlpaStudio · Téléchargements',
    },
  },
  nitro: {
    // Autorise les gros uploads / téléchargements
    routeRules: {
      '/api/**': { cors: false },
    },
  },
})
