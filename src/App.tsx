import { useEffect, useState, type ComponentType } from 'react'
import Crossword from './games/crossword/Crossword'
import FactOrFiction from './games/facts/FactOrFiction'
import Scramble from './games/scramble/Scramble'
import Sudoku from './games/sudoku/Sudoku'
import Trivia from './games/trivia/Trivia'
import HowToPlay from './lib/HowToPlay'
import { useI18n } from './lib/context'
import { LanguageSelector } from './lib/i18n'
import { getStats, type GameId } from './lib/stats'

interface GameDef {
  id: GameId
  emoji: string
  component: ComponentType
  /** Content depends on the language (word banks), so switching language starts a new game. */
  restartOnLanguageChange?: boolean
}

const GAMES: GameDef[] = [
  { id: 'sudoku', emoji: '🔢', component: Sudoku },
  { id: 'crossword', emoji: '✏️', component: Crossword, restartOnLanguageChange: true },
  { id: 'trivia', emoji: '🧠', component: Trivia },
  { id: 'facts', emoji: '★', component: FactOrFiction },
  { id: 'scramble', emoji: '🔤', component: Scramble, restartOnLanguageChange: true },
]

const route = () => window.location.hash.replace(/^#\/?/, '') as GameId | ''

export default function App() {
  const { lang, t } = useI18n()
  const [current, setCurrent] = useState(route)

  useEffect(() => {
    const onHash = () => setCurrent(route())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const game = GAMES.find((g) => g.id === current)
  const title = game ? t(`game.${game.id}`) : null

  useEffect(() => {
    document.title = title ? `${title} · Brain Games` : 'Brain Games'
  }, [title])

  if (game) {
    const Game = game.component
    return (
      <div className="app">
        <header className="topbar">
          <a href="#/" className="back">
            {t('allGames')}
          </a>
          <h1>
            <span aria-hidden>{game.emoji}</span> {title}
          </h1>
          <LanguageSelector />
        </header>
        <HowToPlay game={game.id} />
        <main>
          <Game key={game.restartOnLanguageChange ? `${game.id}-${lang}` : game.id} />
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <div className="hub-lang">
        <LanguageSelector />
      </div>
      <header className="hero">
        <h1>Brain Games</h1>
        <p>{t('tagline')}</p>
      </header>
      <main className="hub">
        {GAMES.map((g) => {
          const s = getStats(g.id)
          return (
            <a key={g.id} className="game-card" href={`#/${g.id}`}>
              <span className="emoji" aria-hidden>
                {g.emoji}
              </span>
              <h2>{t(`game.${g.id}`)}</h2>
              <p>{t(`blurb.${g.id}`)}</p>
              {s.played > 0 && (
                <span className="card-stats">
                  {g.id === 'sudoku' || g.id === 'crossword'
                    ? t('cardSolved', { n: s.won })
                    : t('cardPlayed', { n: s.played, b: s.bestScore ?? 0 })}
                </span>
              )}
            </a>
          )
        })}
      </main>
    </div>
  )
}
