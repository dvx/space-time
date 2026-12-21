import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@audio': path('./src/audio'),
      '@ui': path('./src/ui'),
      '@logic': path('./src/logic'),
      '@game': path('./src/game'),
      '@render': path('./src/render'),
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        game: path('./index.html'),
        derivation: path('./prototypes/derivation/index.html'),
      },
    },
  },
})
