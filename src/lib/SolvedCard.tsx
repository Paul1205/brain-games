import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useI18n } from './context'
import { currentStreak, puzzleNumber, type DailyGame, type DailyResult } from './daily'
import { dailyShareText, shareText } from './share'
import { formatTime } from './stats'

interface Props {
  /** Daily puzzles get a share button; practice games pass `onNewPuzzle` instead. */
  daily?: { game: DailyGame; slot: string; dateKey: string; result: DailyResult; archive?: boolean }
  seconds: number
  /** Extra line under the time, e.g. letters revealed. */
  detail?: ReactNode
  onNewPuzzle?: () => void
  onClose: () => void
}

/**
 * Pops up over the puzzle the moment it's solved, wherever the page is scrolled,
 * so nobody has to scroll back to the top to find out they've finished.
 */
export default function SolvedCard({ daily, seconds, detail, onNewPuzzle, onClose }: Props) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => closeRef.current?.focus({ preventScroll: true }), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const share = async () => {
    if (!daily) return
    const streak = daily.archive ? 0 : currentStreak(daily.slot, daily.dateKey, true)
    const text = dailyShareText(t, daily.game, puzzleNumber(daily.dateKey), daily.result, streak)
    if ((await shareText(text)) === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  return (
    <div className="solved-card" role="dialog" aria-modal="false" aria-labelledby="solved-title">
      <button ref={closeRef} className="solved-close" aria-label={t('solved.close')} onClick={onClose}>
        ×
      </button>
      <div className="solved-emoji" aria-hidden>
        🎉
      </div>
      <h2 id="solved-title">{t('solved.title')}</h2>
      <p className="solved-time">⏱ {formatTime(seconds)}</p>
      {detail && <p className="muted">{detail}</p>}
      {daily?.result.grid && <pre className="solved-grid" aria-hidden>{daily.result.grid}</pre>}
      <div className="solved-actions">
        {daily && (
          <button className="primary" onClick={share}>
            {copied ? t('daily.copied') : t('daily.share')}
          </button>
        )}
        {onNewPuzzle && (
          <button className="primary" onClick={onNewPuzzle}>
            {t('newPuzzle')}
          </button>
        )}
      </div>
    </div>
  )
}
