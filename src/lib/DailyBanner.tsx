import { useEffect, useState } from 'react'
import { useI18n } from './context'
import { currentStreak, formatCountdown, msUntilTomorrow, puzzleNumber, type DailyGame, type DailyResult } from './daily'
import { formatTime } from './stats'

interface Props {
  game: DailyGame
  /** Storage slot for results/streaks, e.g. "sudoku" or "crossword-ro". */
  slot: string
  dateKey: string
  result?: DailyResult
}

/** Header for a daily puzzle: number, date, streak; once solved, the result, share and countdown. */
export default function DailyBanner({ game, slot, dateKey, result }: Props) {
  const { lang, t } = useI18n()
  const [now, setNow] = useState(() => Date.now())
  const [copied, setCopied] = useState(false)
  const n = puzzleNumber(dateKey)
  const streak = currentStreak(slot, dateKey, Boolean(result))

  const solved = Boolean(result)
  useEffect(() => {
    if (!solved) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [solved])

  const [y, m, d] = dateKey.split('-').map(Number)
  const date = new Date(y, m - 1, d).toLocaleDateString(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const title = t('daily.title', { game: t(game === 'sudoku' ? 'daily.sudoku' : 'daily.crossword'), n })

  const share = async () => {
    if (!result) return
    const detail =
      game === 'sudoku'
        ? `${t('sudoku.mistakes', { n: result.mistakes })} · ${t('daily.hints', { n: result.helps })}`
        : t('daily.revealed', { n: result.helps })
    const url = `${location.origin}${location.pathname}#/daily/${game}`
    const text = [`${title} ✅`, `⏱ ${formatTime(result.seconds)} · ${detail}`, streak > 1 ? t('daily.streak', { n: streak }) : '', url]
      .filter(Boolean)
      .join('\n')
    try {
      // Phones get the native share sheet; desktops copy to the clipboard.
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text })
        return
      }
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      /* share cancelled or clipboard blocked */
    }
  }

  return (
    <div className={`daily-banner ${result ? 'solved' : ''}`}>
      <div className="daily-head">
        <span className="daily-badge">{t('daily.badge')}</span>
        <b>{title}</b>
        <span className="muted">{date}</span>
        {streak > 0 && <span className="streak">{t('daily.streak', { n: streak })}</span>}
      </div>
      {result ? (
        <div className="daily-result">
          <span>
            ✅ {t('daily.solvedIn', { time: formatTime(result.seconds) })}
            {game === 'sudoku'
              ? ` · ${t('sudoku.mistakes', { n: result.mistakes })} · ${t('daily.hints', { n: result.helps })}`
              : result.helps
                ? ` · ${t('daily.revealed', { n: result.helps })}`
                : ''}
          </span>
          <button className="primary" onClick={share}>
            {copied ? t('daily.copied') : t('daily.share')}
          </button>
          <span className="muted">{t('daily.next', { time: formatCountdown(msUntilTomorrow(new Date(now))) })}</span>
          <a href={`#/${game}`}>{t('daily.practice')}</a>
        </div>
      ) : (
        <p className="muted daily-intro">{t('daily.intro')}</p>
      )}
    </div>
  )
}
