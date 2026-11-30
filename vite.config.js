import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const DAY = 60 * 60 * 24

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Installable app + offline support. The service worker:
    // - precaches the app's own files; on a new deploy only files that changed are re-downloaded
    // - keeps PokéAPI data, sprites and cries cache-first: once stored, the same data is never
    //   requested from the network again (it doesn't change)
    VitePWA({
      // A new version waits until Rotom has told you about it (see src/lib/update.js), then the
      // app switches over and reloads. Registered from the app code, not an injected script.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Dexly',
        short_name: 'Dexly',
        description: 'Browse every Pokémon: forms, evolutions, moves, cries — works offline.',
        // Dark like the backdrop around the Rotom-coloured phone, so the real status bar and
        // navigation bar don't show a red strip. Full screen where supported (Android).
        theme_color: '#14161f',
        background_color: '#14161f',
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        // The app is English-only: skip the Cyrillic/Greek/Vietnamese font files.
        globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/pokeapi\.co\/api\/v2\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'dexly-pokeapi',
              expiration: { maxEntries: 4000, maxAgeSeconds: 180 * DAY, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: /^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'dexly-sprites',
              expiration: { maxEntries: 2500, maxAgeSeconds: 180 * DAY, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: /^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/cries\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'dexly-cries',
              expiration: { maxEntries: 1500, maxAgeSeconds: 180 * DAY, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
})
