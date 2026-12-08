import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const DAY = 60 * 60 * 24

// The app's version, shown on the phone's chin: package.json's major.minor, then the number of
// commits — so every push to main is a new version (v1.0.196, v1.0.197…)
function appVersion() {
  const [major = 1, minor = 0] = JSON.parse(readFileSync(new URL('./package.json', import.meta.url))).version.split('.')
  let build = process.env.GITHUB_RUN_NUMBER ?? '0'
  try {
    build = execSync('git rev-list --count HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    // (no git here: the CI run number, or 0)
  }
  return `${major}.${minor}.${build}`
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
  },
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
