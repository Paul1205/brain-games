import { useState } from 'react'
import { DAILY_GAMES, GAMES } from '../games'
import { useI18n } from '../lib/context'
import { dailySlot, dateKey, getDailyResults, type DailyGame } from '../lib/daily'
import { calendar, summarize, type DayState, type SeriesSummary } from '../lib/history'
import { formatTime, getStats, type GameStats } from '../lib/stats'
import { CATEGORIES } from '../games/trivia/categories'
import { getTally } from '../lib/triviaTally'
import Backup from './Backup'

const WEEKS = 6
const RECENT = 14
const TIMED = new Set(['sudoku', 'crossword', 'mini'])
const SUDOKU_LEVELS = ['easy', 'medium', 'hard', 'expert'] as const

/** Everything here is read from this browser's saved data: there is no server. */
export default function Stats() {
  const { lang, t } = useI18n()
  // bumped after a restore, so everything below is read again from storage
  const [, setRestored] = useState(0)
  const today = dateKey()
  const fmt = new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', { day: 'numeric', month: 'short' })
  const day = (key: string) => {
    const [y, m, d] = key.split('-').map(Number)
    return fmt.format(new Date(y, m - 1, d))
  }
  const time = (s: number | undefined) => (s === undefined ? t('stats.noTime') : formatTime(s))

  const series = DAILY_GAMES.map((id) => {
    const results = getDailyResults(dailySlot(id, lang))
    return { id, results, summary: summarize(results, today) }
  })
  const games = GAMES.map((g) => ({ ...g, stats: getStats(g.id) }))
  const nothingYet = games.every((g) => g.stats.played === 0) && series.every((s) => s.summary.solved === 0)

  return (
    <div className="stats-page">
      <p className="muted">{t('stats.sub')}</p>
      {nothingYet && <p className="banner stats-empty">{t('stats.none')}</p>}

      <h2>{t('stats.daily')}</h2>
      <div className="stats-series">
        {series.map(({ id, results, summary }) => (
          <section key={id} className="stats-card" aria-labelledby={`stats-${id}`}>
            <h3 id={`stats-${id}`}>
              <span aria-hidden>{GAMES.find((g) => g.id === id)!.emoji}</span> {t(`daily.${id as DailyGame}`)}
            </h3>
            {summary.solved === 0 ? (
              <p className="muted">
                {t('stats.noSolves')} <a href={`#/daily/${id}`}>{t('stats.playToday')}</a>
              </p>
            ) : (
              <>
                <dl className="stat-tiles">
                  <Tile label={t('stats.solved')} value={summary.solved} />
                  <Tile label={t('stats.current')} value={t('stats.days', { n: summary.current })} />
                  <Tile label={t('stats.bestStreak')} value={t('stats.days', { n: summary.best })} />
                  <Tile label={t(id === 'trivia' ? 'stats.perfect' : 'stats.unaided')} value={summary.unaided} />
                  <Tile label={t('stats.bestTime')} value={time(summary.bestTime)} />
                  <Tile label={t('stats.avgTime')} value={time(summary.avgTime)} />
                </dl>
                <Calendar game={id} results={results} today={today} day={day} time={time} />
                <SolveTimes game={id} summary={summary} day={day} />
              </>
            )}
          </section>
        ))}
      </div>

      <h2>{t('stats.games')}</h2>
      <div className="stats-table-wrap">
        <table className="stats-table">
          <thead>
            <tr>
              <th scope="col">{t('stats.game')}</th>
              <th scope="col">{t('stats.played')}</th>
              <th scope="col">{t('stats.won')}</th>
              <th scope="col">{t('stats.best')}</th>
            </tr>
          </thead>
          <tbody>
            {games.map((g) => (
              <tr key={g.id}>
                <th scope="row">
                  <a href={`#/${g.id}`}>
                    <span aria-hidden>{g.emoji}</span> {t(`game.${g.id}`)}
                  </a>
                </th>
                <td>{g.stats.played}</td>
                <td>
                  {g.stats.won}
                  {g.stats.played > 0 && <span className="muted"> · {Math.round((g.stats.won / g.stats.played) * 100)}%</span>}
                </td>
                <td className="stats-best">{best(g.id, g.stats)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TriviaCategories />

      <Backup onRestored={() => setRestored((n) => n + 1)} />
    </div>
  )

  function best(id: string, s: GameStats) {
    if (!TIMED.has(id)) return s.bestScore === undefined ? t('stats.noTime') : String(s.bestScore)
    if (id !== 'sudoku') return time(s.bestTimes?.standard)
    const levels = SUDOKU_LEVELS.filter((l) => s.bestTimes?.[l] !== undefined)
    if (!levels.length) return t('stats.noTime')
    return levels.map((l) => (
      <span key={l} className="best-line">
        {t(`sudoku.${l}`)} {formatTime(s.bestTimes![l])}
      </span>
    ))
  }
}

function Calendar({ game, results, today, day, time }: {
  game: DailyGame
  results: Parameters<typeof calendar>[0]
  today: string
  day: (key: string) => string
  time: (s: number | undefined) => string
}) {
  const { t } = useI18n()
  const weeks = calendar(results, WEEKS, today)
  const label = (d: (typeof weeks)[number][number]) =>
    `${day(d.date)}: ${t(stateKey(game, d.state))}${d.seconds !== undefined ? ` (${time(d.seconds)})` : ''}`
  return (
    <figure className="stats-calendar">
      <figcaption className="muted">{t('stats.calendar', { n: WEEKS })}</figcaption>
      <div className="cal-grid" role="list">
        {t('stats.weekdays')
          .split(' ')
          .map((w, i) => (
            <span key={`w${i}`} className="cal-head" aria-hidden>
              {w}
            </span>
          ))}
        {weeks.flat().map((d) =>
          d.state === 'none' || d.state === 'future' ? (
            <span key={d.date} role="listitem" className={`cal-day ${d.state}`} title={label(d)} aria-label={label(d)} />
          ) : (
            // every day with a puzzle opens it: today's, or a past one from the archive
            <span key={d.date} role="listitem">
              <a
                className={`cal-day ${d.state}`}
                href={d.state === 'today' ? `#/daily/${game}` : `#/daily/${game}/${d.date}`}
                title={label(d)}
                aria-label={label(d)}
              />
            </span>
          ),
        )}
      </div>
      <div className="cal-legend" aria-hidden>
        <span><i className="cal-day unaided" /> {t(stateKey(game, 'unaided'))}</span>
        <span><i className="cal-day helped" /> {t(stateKey(game, 'helped'))}</span>
        <span><i className="cal-day late" /> {t('stats.state.late')}</span>
        <span><i className="cal-day missed" /> {t('stats.state.missed')}</span>
      </div>
    </figure>
  )
}

/** A trivia day isn't "helped": its colours mean every answer right, or not. */
function stateKey(game: DailyGame, state: DayState) {
  if (game === 'trivia' && state === 'unaided') return 'stats.state.perfect'
  if (game === 'trivia' && state === 'helped') return 'stats.state.imperfect'
  return `stats.state.${state}` as const
}

function SolveTimes({ game, summary, day }: { game: DailyGame; summary: SeriesSummary; day: (key: string) => string }) {
  const { t } = useI18n()
  const recent = summary.solves.slice(-RECENT)
  const max = Math.max(...recent.map((s) => s.seconds), 1)
  return (
    <figure className="stats-times">
      <figcaption className="muted">
        {t('stats.recent')} <span className="times-max">max {formatTime(max)}</span>
      </figcaption>
      <ol className="time-bars">
        {recent.map((s) => {
          const label = `${day(s.date)}: ${formatTime(s.seconds)}, ${t(stateKey(game, s.unaided ? 'unaided' : 'helped'))}`
          return (
            <li key={s.date} title={label} aria-label={label}>
              <span className={`bar ${s.unaided ? 'unaided' : 'helped'}`} style={{ height: `${Math.max(4, (s.seconds / max) * 100)}%` }} />
              <span className="bar-day" aria-hidden>
                {Number(s.date.slice(8))}
              </span>
            </li>
          )
        })}
      </ol>
    </figure>
  )
}

/** How often each trivia category is answered right: where you're strong, and where you're not. */
function TriviaCategories() {
  const { t } = useI18n()
  const tally = getTally()
  const rows = CATEGORIES.filter((c) => tally[c]?.asked).map((c) => ({ c, ...tally[c], pct: Math.round((tally[c].right / tally[c].asked) * 100) }))
  if (!rows.length) return null
  const weakest = rows.length > 1 ? rows.reduce((a, b) => (b.pct < a.pct ? b : a)) : undefined
  return (
    <section className="trivia-cats" aria-labelledby="stats-cats">
      <h2 id="stats-cats">{t('stats.categories')}</h2>
      <ul className="cat-bars">
        {rows.map((r) => (
          <li key={r.c}>
            <span className="cat-name">{t(`cat.${r.c}`)}</span>
            <span className="cat-bar" aria-hidden>
              <span style={{ width: `${r.pct}%` }} />
            </span>
            <span className="cat-pct">{t('stats.catScore', { p: r.pct, r: r.right, n: r.asked })}</span>
          </li>
        ))}
      </ul>
      {weakest && weakest.pct < 100 && <p className="muted">{t('stats.weakest', { c: t(`cat.${weakest.c}`) })}</p>}
    </section>
  )
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-tile">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
