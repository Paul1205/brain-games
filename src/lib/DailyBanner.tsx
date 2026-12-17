import { useEffect, useState } from 'react'
import { useI18n } from './context'
import { currentStreak, dateKey as todayKey, formatCountdown, msUntilTomorrow, puzzleNumber, type DailyGame, type DailyResult } from './daily'
import { addDays } from './history'
import { dailyShareText, scrambleScore, shareText, triviaScore } from './share'
import { formatTime } from './stats'

interface Props {
  game: DailyGame
  /** Storage slot for results/streaks, e.g. "sudoku" or "crossword-ro". */
  slot: string
  dateKey: string
  result?: DailyResult
  /** A past day's puzzle opened from the archive. */
  archive?: boolean
}

/** Header for a daily puzzle: number, date, streak; once solved, the result, share and countdown. */
export default function DailyBanner({ game, slot, dateKey, result, archive = false }: Props) {
  const { lang, t } = useI18n()
  const [now, setNow] = useState(() => Date.now())
  const [copied, setCopied] = useState(false)
  const n = puzzleNumber(dateKey)
  // a puzzle caught up on later isn't part of a streak, so its page doesn't show one
  const streak = archive ? 0 : currentStreak(slot, dateKey, Boolean(result))
  const today = todayKey()
  const prev = n > 1 ? addDays(dateKey, -1) : undefined
  const next = archive ? addDays(dateKey, 1) : undefined
  const link = (key: string) => (key === today ? `#/daily/${game}` : `#/daily/${game}/${key}`)

  const solved = Boolean(result)
  useEffect(() => {
    if (!solved || archive) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [solved, archive])

  const [y, m, d] = dateKey.split('-').map(Number)
  const date = new Date(y, m - 1, d).toLocaleDateString(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const title = t('daily.title', { game: t(`daily.${game}`), n })

  const share = async () => {
    if (!result) return
    if ((await shareText(dailyShareText(t, game, n, result, streak))) === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  return (
    <div className={`daily-banner ${result ? 'solved' : ''}`}>
      <div className="daily-head">
        <span className={`daily-badge ${archive ? 'archive' : ''}`}>{t(archive ? 'daily.archive' : 'daily.badge')}</span>
        <b>{title}</b>
        <span className="muted">{date}</span>
        {streak > 0 && <span className="streak">{t('daily.streak', { n: streak })}</span>}
        <nav className="daily-nav" aria-label={t('daily.navLabel')}>
          {prev && (
            <a href={link(prev)} aria-label={t('daily.prevLabel', { n: n - 1 })}>
              ‹ #{n - 1}
            </a>
          )}
          {next && (
            <a href={link(next)} aria-label={next === today ? t('daily.todayLabel') : t('daily.nextLabel', { n: n + 1 })}>
              {next === today ? t('daily.today') : `#${n + 1} ›`}
            </a>
          )}
        </nav>
      </div>
      {result ? (
        <div className="daily-result">
          <span>
            ✅ {t('daily.solvedIn', { time: formatTime(result.seconds) })}
            {game === 'sudoku'
              ? ` · ${t('sudoku.mistakes', { n: result.mistakes })} · ${t('daily.hints', { n: result.helps })}`
              : game === 'trivia'
                ? ` · ${triviaScore(t, result)}`
                : game === 'scramble'
                  ? ` · ${scrambleScore(t, result)}`
                : result.helps
                ? ` · ${t('daily.revealed', { n: result.helps })}`
                : ''}
          </span>
          <button className="primary" onClick={share}>
            {copied ? t('daily.copied') : t('daily.share')}
          </button>
          {!archive && <span className="muted">{t('daily.next', { time: formatCountdown(msUntilTomorrow(new Date(now))) })}</span>}
          <a href={`#/${game}`}>{t('daily.practice')}</a>
        </div>
      ) : (
        <p className="muted daily-intro">{t(archive ? 'daily.archiveIntro' : 'daily.intro')}</p>
      )}
    </div>
  )
}
