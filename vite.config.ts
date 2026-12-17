import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'
import { routePreload } from './vite-plugin-route-preload.ts'
import { serviceWorker } from './vite-plugin-sw.ts'
import { splitLanguages } from './vite-plugin-split-lang.ts'

// base './' makes the build work from any sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [
    // React's API on Preact (react → preact/compat): about a quarter of the size
    preact(),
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
    // `?lang=en` imports of bilingual content get just that language (the trivia bank)
    splitLanguages(),
    serviceWorker(),
  ],
})
