import { dateKey, isArchiveDate, type DailyGame } from './lib/daily'
import { lazyGame, type LazyGame } from './lib/lazyGame'
import type { GameId } from './lib/stats'

interface GameDef {
  id: GameId
  emoji: string
  /** `date`: a past daily from the archive (YYYY-MM-DD); without it, a daily is today's. */
  component: LazyGame<{ daily?: boolean; date?: string }>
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

export const DAILY_GAMES: DailyGame[] = ['mini', 'sudoku', 'crossword', 'trivia', 'scramble']

/** The stats page (#/stats): downloaded on demand like a game. */
export const StatsPage = lazyGame<object>(() => import('./stats/Stats'))

/**
 * "#/sudoku" → { id: 'sudoku' }, "#/daily/sudoku" → { id: 'sudoku', daily: true },
 * "#/daily/sudoku/2026-12-12" → { id: 'sudoku', daily: true, date: '2026-12-12' } (the archive).
 * An archive link to today is just today's daily; one to a day with no puzzle goes nowhere.
 */
export const route = (): { id: GameId | 'stats' | ''; daily: boolean; date?: string } => {
  const path = window.location.hash.replace(/^#\/?/, '')
  if (!path.startsWith('daily/')) return { id: path as GameId | 'stats' | '', daily: false }
  const [id, date, ...rest] = path.slice(6).split('/')
  if (date === undefined || date === dateKey()) return { id: id as GameId, daily: true }
  if (rest.length || !isArchiveDate(date)) return { id: '', daily: true }
  return { id: id as GameId, daily: true, date }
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
