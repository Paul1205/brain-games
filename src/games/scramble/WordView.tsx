import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useI18n } from '../../lib/context'
import { focusOnMount } from '../../lib/focus'
import { clean, type Word, type WordState } from './word'

interface Props {
  w: Word
  index: number
  total: number
  score: number
  state: WordState
  onChange: (next: WordState) => void
  onNext: () => void
  /** Daily: the clock, shown in the toolbar. */
  extra?: string
}

/** One scrambled word: the tiles, the guess box, clue / letter / give-up buttons, then the answer. */
export default function WordView({ w, index, total, score, state, onChange, onNext, extra }: Props) {
  const { t } = useI18n()
  const [shake, setShake] = useState(false)
  // wrong guesses so far on this word: each one is announced, numbered so a repeat still gets read
  const [missed, setMissed] = useState({ index, n: 0 })
  const misses = missed.index === index ? missed.n : 0
  const inputRef = useRef<HTMLInputElement>(null)
  const { guess, hints, clue, status } = state

  useEffect(() => {
    if (status === 'playing') inputRef.current?.focus()
  }, [index, status])

  const announcement =
    status === 'solved' ? t('scr.nice') : status === 'skipped' ? t('scr.was', { w: w.answer }) : misses ? t('scr.tryAgain', { n: misses }) : ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (status !== 'playing') return
    if (guess.trim().toUpperCase() === w.answer) {
      onChange({ ...state, status: 'solved' })
    } else {
      setShake(true)
      setMissed({ index, n: misses + 1 })
      setTimeout(() => setShake(false), 400)
    }
  }

  const revealLetter = () => {
    const n = Math.min(hints + 1, w.answer.length - 1)
    onChange({ ...state, hints: n, guess: w.answer.slice(0, n) })
    inputRef.current?.focus()
  }

  return (
    <>
      <div className="toolbar">
        <div className="meta">
          <span>{t('scr.word', { i: index + 1, n: total })}</span>
          <span>{t('score', { n: score })}</span>
          {extra && <span>{extra}</span>}
        </div>
      </div>
      <div className="tiles" aria-label={t('scr.letterList', { l: w.scrambled.split('').join(' ') })}>
        {(status === 'playing' ? w.scrambled : w.answer).split('').map((ch, i) => (
          <span key={i} className={`tile ${status !== 'playing' ? 'solved' : ''}`}>
            {ch}
          </span>
        ))}
      </div>
      {clue || status !== 'playing' ? <p className="clue">💡 {w.clue}</p> : null}

      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      {status === 'playing' ? (
        <>
          <form onSubmit={submit} className={`guess-form ${shake ? 'shake' : ''}`}>
            <input
              ref={inputRef}
              value={guess}
              onChange={(e) => onChange({ ...state, guess: clean(e.currentTarget.value) })}
              maxLength={w.answer.length}
              placeholder={t('scr.letters', { n: w.answer.length })}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label={t('scr.answer')}
            />
            <button type="submit">{t('scr.guess')}</button>
          </form>
          <div className="actions">
            <button onClick={() => onChange({ ...state, clue: true })} disabled={clue}>
              {t('scr.showClue')}
            </button>
            <button onClick={revealLetter} disabled={hints >= w.answer.length - 1}>
              {t('scr.revealLetter')}
            </button>
            <button onClick={() => onChange({ ...state, status: 'skipped' })}>{t('scr.giveUp')}</button>
          </div>
        </>
      ) : (
        <div className="feedback">
          <p>{status === 'solved' ? t('scr.nice') : t('scr.was', { w: w.answer })}</p>
          <button onClick={onNext} ref={focusOnMount}>
            {index + 1 >= total ? t('seeResults') : t('scr.next')}
          </button>
        </div>
      )}
    </>
  )
}
