import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { routePreload } from './vite-plugin-route-preload.ts'
import { serviceWorker } from './vite-plugin-sw.ts'

// base './' makes the build work from any sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [
    react(),
    // keep in step with the lazy imports in src/games.ts
    routePreload({
      sudoku: 'src/games/sudoku/Sudoku.tsx',
      mini: 'src/games/mini/Mini.tsx',
      crossword: 'src/games/crossword/Crossword.tsx',
      trivia: 'src/games/trivia/Trivia.tsx',
      facts: 'src/games/facts/FactOrFiction.tsx',
      scramble: 'src/games/scramble/Scramble.tsx',
      stats: 'src/stats/Stats.tsx',
    }),
    serviceWorker(),
  ],
})
