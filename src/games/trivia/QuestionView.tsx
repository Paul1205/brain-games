import { useEffect } from 'react'
import { useI18n } from '../../lib/context'
import { focusOnMount } from '../../lib/focus'
import { answerKey } from '../../lib/keys'
import { reportUrl } from '../../lib/report'
import { questionId } from '../../lib/rotation'
import type { Question } from './questions'
import { SECONDS, type Round } from './round'

function triviaReport(q: Question): string {
  const line = (lang: 'en' | 'ro') => `${q[lang][0]} → ${q[lang][1][0]} (${q[lang][1].slice(1).join(' / ')})`
  return reportUrl(`Trivia: ${q.en[0]}`, [`Question \`${questionId(q)}\` (${q.c})`, '', `EN: ${line('en')}`, `RO: ${line('ro')}`])
}

/** The question on screen: progress, timer bar, answers, and feedback once answered. */
export default function QuestionView({
  round,
  onPick,
  onNext,
  onFiftyFifty,
}: {
  round: Round
  onPick: (i: number) => void
  onNext: () => void
  /** Practice rounds offer the 50:50 lifeline. */
  onFiftyFifty?: () => void
}) {
  const { lang, t } = useI18n()
  const q = round.questions[round.index]
  const answered = round.picked !== null
  const [text, answers, note] = q[lang]
  const correctText = answers[0]
  const verdict =
    round.picked === null
      ? ''
      : round.picked === 0
        ? t('trivia.correct')
        : round.picked === -1
          ? t('trivia.timeUp', { a: correctText })
          : t('trivia.wrong', { a: correctText })

  useEffect(() => {
    if (answered) return
    const onKey = (e: KeyboardEvent) => {
      const k = answerKey(e, q.order.length)
      if (k === undefined || round.removed.includes(q.order[k])) return
      e.preventDefault()
      onPick(q.order[k])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answered, q, round.removed, onPick])
  return (
    <>
      <div className="toolbar">
        <div className="meta">
          <span>{t('trivia.question', { i: round.index + 1, n: round.questions.length })}</span>
          <span>{t(`cat.${q.c}`)}</span>
          <span>{t('score', { n: round.score })}</span>
          {round.streak >= 3 && <span className="streak">{t('trivia.streak', { n: round.streak })}</span>}
        </div>
        {onFiftyFifty && (
          <button className="lifeline" onClick={onFiftyFifty} disabled={!round.lifeline || answered} aria-label={t('trivia.fiftyLabel')}>
            50:50
          </button>
        )}
      </div>
      <div className="timer-bar">
        <div style={{ width: `${(round.timeLeft / SECONDS) * 100}%` }} />
      </div>
      <h2 className="question">{text}</h2>
      <div className="options">
        {q.order.map((i, k) => {
          const removed = round.removed.includes(i)
          const cls = answered ? (i === 0 ? 'correct' : i === round.picked ? 'incorrect' : 'dim') : removed ? 'removed' : ''
          return (
            <button key={i} className={`option ${cls}`} onClick={() => onPick(i)} disabled={answered || removed}>
              <kbd className="key-hint" aria-hidden>
                {k + 1}
              </kbd>
              {answers[i]}
            </button>
          )
        })}
      </div>
      {/* always on the page, so screen readers announce the verdict the moment it appears */}
      <p className="visually-hidden" role="status">
        {verdict}
      </p>
      {answered && (
        <div className="feedback">
          <p>
            {verdict}
            {note ? ` ${note}` : ''}
          </p>
          <a className="report-link" href={triviaReport(q)} target="_blank" rel="noopener noreferrer">
            {t('report')}
          </a>
          <button onClick={onNext} ref={focusOnMount}>
            {round.index + 1 >= round.questions.length ? t('seeResults') : t('trivia.next')}
          </button>
        </div>
      )}
    </>
  )
}
