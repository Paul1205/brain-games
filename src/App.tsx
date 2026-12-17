import { Suspense, useEffect, useState } from 'react'
import { DAILY_GAMES, GAMES, route, StatsPage } from './games'
import { currentStreak, dailySlot, dateKey, getDailyResult, puzzleNumber, type DailyGame } from './lib/daily'
import HowToPlay from './lib/HowToPlay'
import TodayShare from './lib/TodayShare'
import { useI18n } from './lib/context'
import { LanguageSelector } from './lib/i18n'
import { formatTime, getStats } from './lib/stats'

const emojiOf = (id: string) => GAMES.find((g) => g.id === id)!.emoji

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
  const stats = current.id === 'stats' && !current.daily
  const title = game
    ? dailyOk
      ? t('daily.title', { game: t(`daily.${current.id as DailyGame}`), n: puzzleNumber(current.date ?? dateKey()) })
      : t(`game.${game.id}`)
    : stats
      ? t('stats.title')
      : null

  useEffect(() => {
    document.title = title ? `${title} · Brain Games` : 'Brain Games'
  }, [title])

  if (stats) {
    return (
      <div className="app">
        <header className="topbar">
          <a href="#/" className="back">
            {t('allGames')}
          </a>
          <h1>
            <span aria-hidden>📊</span> {title}
          </h1>
          <LanguageSelector />
        </header>
        <main>
          <Suspense fallback={<p className="muted loading">{t('loading')}</p>}>
            <StatsPage />
          </Suspense>
        </main>
      </div>
    )
  }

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
          <Suspense fallback={<p className="muted loading">{t('loading')}</p>}>
            <Game
              key={`${current.daily ? `daily-${current.date ?? ''}-` : ''}${game.id}${game.restartOnLanguageChange ? `-${lang}` : ''}`}
              daily={dailyOk}
              date={dailyOk ? current.date : undefined}
            />
          </Suspense>
        </main>
      </div>
    )
  }

  const todayKey = dateKey()
  const today = DAILY_GAMES.map((id) => {
    const slot = dailySlot(id, lang)
    return { id, slot, result: getDailyResult(slot, todayKey) }
  })

  return (
    <div className="app">
      <div className="hub-lang">
        <a href="#/stats" className="stats-link">
          {t('stats.link')}
        </a>
        <LanguageSelector />
      </div>
      <header className="hero">
        <h1>Brain Games</h1>
        <p>{t('tagline')}</p>
      </header>
      <section className="daily-section">
        <h2>{t('daily.heading')}</h2>
        <p className="muted">
          {t('daily.sub')} <a href="#/stats">{t('daily.archiveLink')}</a>
        </p>
        <div className="daily-cards">
          {today.map(({ id, slot, result }) => {
            const streak = currentStreak(slot, todayKey)
            return (
              <a key={id} className={`daily-card ${result ? 'solved' : ''}`} href={`#/daily/${id}`}>
                <span className="daily-badge">#{puzzleNumber(todayKey)}</span>
                <h3>
                  <span aria-hidden>{emojiOf(id)}</span> {t(`daily.${id}`)}
                </h3>
                <span className="daily-status">
                  {result ? `✅ ${t('daily.solvedIn', { time: formatTime(result.seconds) })}` : t('daily.notSolved')}
                </span>
                {streak > 0 && <span className="streak">{t('daily.streak', { n: streak })}</span>}
              </a>
            )
          })}
        </div>
        <TodayShare dateKey={todayKey} n={puzzleNumber(todayKey)} daily={today.map(({ id, result }) => ({ game: id, emoji: emojiOf(id), result }))} />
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
