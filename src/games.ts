import type { DailyGame } from './lib/daily'
import { lazyGame, type LazyGame } from './lib/lazyGame'
import type { GameId } from './lib/stats'

interface GameDef {
  id: GameId
  emoji: string
  component: LazyGame<{ daily?: boolean }>
  /** Content depends on the language (word banks), so switching language starts a new game. */
  restartOnLanguageChange?: boolean
}

// Each game (with its word banks and questions) is a separate download, fetched when first opened,
// so the home page doesn't wait for every game's content.
export const GAMES: GameDef[] = [
  { id: 'sudoku', emoji: '🔢', component: lazyGame(() => import('./games/sudoku/Sudoku')) },
  { id: 'mini', emoji: '🧩', component: lazyGame(() => import('./games/mini/Mini')), restartOnLanguageChange: true },
  {
    id: 'crossword',
    emoji: '✏️',
    component: lazyGame(() => import('./games/crossword/Crossword')),
    restartOnLanguageChange: true,
  },
  { id: 'trivia', emoji: '🧠', component: lazyGame(() => import('./games/trivia/Trivia')) },
  { id: 'facts', emoji: '★', component: lazyGame(() => import('./games/facts/FactOrFiction')) },
  { id: 'scramble', emoji: '🔤', component: lazyGame(() => import('./games/scramble/Scramble')), restartOnLanguageChange: true },
]

export const DAILY_GAMES: DailyGame[] = ['mini', 'sudoku', 'crossword']

/** The stats page (#/stats): downloaded on demand like a game. */
export const StatsPage = lazyGame<object>(() => import('./stats/Stats'))

/** "#/sudoku" → { id: 'sudoku' }, "#/daily/sudoku" → { id: 'sudoku', daily: true } */
export const route = () => {
  const path = window.location.hash.replace(/^#\/?/, '')
  const daily = path.startsWith('daily/')
  return { id: (daily ? path.slice(6) : path) as GameId | 'stats' | '', daily }
}

/** The game the current URL points to, if any. */
export function routeGame() {
  const { id, daily } = route()
  return GAMES.find((g) => g.id === id && (!daily || (DAILY_GAMES as string[]).includes(id)))
}

/** The on-demand page (a game or the stats page) the current URL points to, if any. */
export function routePage() {
  const { id, daily } = route()
  return id === 'stats' && !daily ? StatsPage : routeGame()?.component
}
