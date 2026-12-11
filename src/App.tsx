import { useEffect, useState, type ComponentType } from 'react'
import Crossword from './games/crossword/Crossword'
import Mini from './games/mini/Mini'
import FactOrFiction from './games/facts/FactOrFiction'
import Scramble from './games/scramble/Scramble'
import Sudoku from './games/sudoku/Sudoku'
import Trivia from './games/trivia/Trivia'
import { currentStreak, dateKey, getDailyResult, puzzleNumber, type DailyGame } from './lib/daily'
import HowToPlay from './lib/HowToPlay'
import { useI18n } from './lib/context'
import { LanguageSelector } from './lib/i18n'
import { formatTime, getStats, type GameId } from './lib/stats'

interface GameDef {
  id: GameId
  emoji: string
  component: ComponentType<{ daily?: boolean }>
  /** Content depends on the language (word banks), so switching language starts a new game. */
  restartOnLanguageChange?: boolean
}

const GAMES: GameDef[] = [
  { id: 'sudoku', emoji: '🔢', component: Sudoku },
  { id: 'mini', emoji: '🧩', component: Mini, restartOnLanguageChange: true },
  { id: 'crossword', emoji: '✏️', component: Crossword, restartOnLanguageChange: true },
  { id: 'trivia', emoji: '🧠', component: Trivia },
  { id: 'facts', emoji: '★', component: FactOrFiction },
  { id: 'scramble', emoji: '🔤', component: Scramble, restartOnLanguageChange: true },
]

const DAILY_GAMES: DailyGame[] = ['mini', 'sudoku', 'crossword']

/** "#/sudoku" → { id: 'sudoku' }, "#/daily/sudoku" → { id: 'sudoku', daily: true } */
const route = () => {
  const path = window.location.hash.replace(/^#\/?/, '')
  const daily = path.startsWith('daily/')
  return { id: (daily ? path.slice(6) : path) as GameId | '', daily }
}

export default function App() {
  const { lang, t } = useI18n()
  const [current, setCurrent] = useState(route)
  const dailyOk = current.daily && (DAILY_GAMES as string[]).includes(current.id)

  useEffect(() => {
    const onHash = () => setCurrent(route())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const game = GAMES.find((g) => g.id === current.id && (!current.daily || dailyOk))
  const title = game
    ? dailyOk
      ? t('daily.title', { game: t(`daily.${current.id as DailyGame}`), n: puzzleNumber(dateKey()) })
      : t(`game.${game.id}`)
    : null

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
        <HowToPlay key={`${game.id}-${dailyOk}`} game={game.id} collapsed={dailyOk} />
        <main>
          <Game
            key={`${current.daily ? 'daily-' : ''}${game.id}${game.restartOnLanguageChange ? `-${lang}` : ''}`}
            daily={dailyOk}
          />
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
      <section className="daily-section">
        <h2>{t('daily.heading')}</h2>
        <p className="muted">{t('daily.sub')}</p>
        <div className="daily-cards">
          {DAILY_GAMES.map((id) => {
            // word games have a separate series per language
            const slot = id === 'sudoku' ? id : `${id}-${lang}`
            const today = dateKey()
            const result = getDailyResult(slot, today)
            const streak = currentStreak(slot, today)
            return (
              <a key={id} className={`daily-card ${result ? 'solved' : ''}`} href={`#/daily/${id}`}>
                <span className="daily-badge">#{puzzleNumber(today)}</span>
                <h3>
                  <span aria-hidden>{GAMES.find((g) => g.id === id)!.emoji}</span> {t(`daily.${id}`)}
                </h3>
                <span className="daily-status">
                  {result ? `✅ ${t('daily.solvedIn', { time: formatTime(result.seconds) })}` : t('daily.notSolved')}
                </span>
                {streak > 0 && <span className="streak">{t('daily.streak', { n: streak })}</span>}
              </a>
            )
          })}
        </div>
      </section>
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
                  {g.id === 'sudoku' || g.id === 'crossword' || g.id === 'mini'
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
