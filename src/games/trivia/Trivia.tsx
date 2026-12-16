import { useEffect, useState } from 'react'
import { useI18n } from '../../lib/context'
import { shuffle } from '../../lib/random'
import { getStats, recordResult } from '../../lib/stats'
import { CATEGORIES, QUESTIONS, type CategoryId, type Question } from './questions'
import { loadSeen, pickRound, saveSeen } from './rotation'

const ROUND = 10
const SECONDS = 20

interface Round {
  /** `order` is a shuffled permutation of answer indexes (0 = correct), shared by both languages. */
  questions: (Question & { order: number[] })[]
  index: number
  score: number
  correct: number
  streak: number
  /** answer index picked; -1 = timed out; null = not answered yet */
  picked: number | null
  timeLeft: number
}

function makeRound(cat: CategoryId | 'all'): Round {
  const pool = cat === 'all' ? QUESTIONS : QUESTIONS.filter((q) => q.c === cat)
  const { picked, seen } = pickRound(pool, loadSeen(), ROUND)
  saveSeen(seen)
  return {
    questions: picked.map((q) => ({ ...q, order: shuffle([0, 1, 2, 3]) })),
    index: 0,
    score: 0,
    correct: 0,
    streak: 0,
    picked: null,
    timeLeft: SECONDS,
  }
}

export default function Trivia() {
  const { lang, t } = useI18n()
  const [category, setCategory] = useState<CategoryId | 'all' | null>(null)
  const [round, setRound] = useState<Round | null>(null)
  const [finished, setFinished] = useState(false)

  const q = round?.questions[round.index]
  const answered = round?.picked !== null

  useEffect(() => {
    if (!round || answered || finished) return
    const timer = setTimeout(() => {
      setRound((r) => {
        if (!r || r.picked !== null) return r
        if (r.timeLeft <= 1) return { ...r, timeLeft: 0, picked: -1, streak: 0 }
        return { ...r, timeLeft: r.timeLeft - 1 }
      })
    }, 1000)
    return () => clearTimeout(timer)
  }, [round, answered, finished])

  const begin = (cat: CategoryId | 'all') => {
    setCategory(cat)
    setRound(makeRound(cat))
    setFinished(false)
  }

  const pick = (answerIndex: number) => {
    setRound((r) => {
      if (!r || r.picked !== null) return r
      const right = answerIndex === 0
      // 100 base + up to 100 speed bonus, ×1.5 once you're on a 3+ streak
      const streak = right ? r.streak + 1 : 0
      const points = right ? Math.round((100 + (r.timeLeft / SECONDS) * 100) * (streak >= 3 ? 1.5 : 1)) : 0
      return { ...r, picked: answerIndex, score: r.score + points, correct: r.correct + (right ? 1 : 0), streak }
    })
  }

  const next = () => {
    if (!round) return
    if (round.index + 1 >= round.questions.length) {
      recordResult('trivia', { won: round.correct >= Math.ceil(round.questions.length * 0.7), score: round.score })
      setFinished(true)
    } else {
      setRound({ ...round, index: round.index + 1, picked: null, timeLeft: SECONDS })
    }
  }

  if (!round || !category) {
    const best = getStats('trivia').bestScore
    return (
      <div className="game trivia">
        <p className="lead">{t('trivia.intro', { n: ROUND, s: SECONDS })}</p>
        {best ? <p className="muted">{t('trivia.best', { n: best })}</p> : null}
        <div className="choice-grid">
          <button className="choice" onClick={() => begin('all')}>
            {t('trivia.mixed')}
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} className="choice" onClick={() => begin(c)}>
              {t(`cat.${c}`)}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (finished) {
    return (
      <div className="game trivia">
        <div className="result-card">
          <h2>{t('points', { n: round.score })}</h2>
          <p>
            {t('trivia.correctOf', { c: round.correct, t: round.questions.length })}
            {round.correct === round.questions.length ? t('trivia.perfect') : ''}
          </p>
          <div className="actions">
            <button onClick={() => begin(category)}>{t('playAgain')}</button>
            <button onClick={() => setRound(null)}>{t('trivia.changeCategory')}</button>
          </div>
        </div>
      </div>
    )
  }

  const [text, answers, note] = q![lang]
  const correctText = answers[0]
  return (
    <div className="game trivia">
      <div className="toolbar">
        <div className="meta">
          <span>{t('trivia.question', { i: round.index + 1, n: round.questions.length })}</span>
          <span>{t(`cat.${q!.c}`)}</span>
          <span>{t('score', { n: round.score })}</span>
          {round.streak >= 3 && <span className="streak">{t('trivia.streak', { n: round.streak })}</span>}
        </div>
      </div>
      <div className="timer-bar">
        <div style={{ width: `${(round.timeLeft / SECONDS) * 100}%` }} />
      </div>
      <h2 className="question">{text}</h2>
      <div className="options">
        {q!.order.map((i) => {
          const cls = answered ? (i === 0 ? 'correct' : i === round.picked ? 'incorrect' : 'dim') : ''
          return (
            <button key={i} className={`option ${cls}`} onClick={() => pick(i)} disabled={answered}>
              {answers[i]}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className="feedback">
          <p>
            {round.picked === 0
              ? t('trivia.correct')
              : round.picked === -1
                ? t('trivia.timeUp', { a: correctText })
                : t('trivia.wrong', { a: correctText })}
            {note ? ` ${note}` : ''}
          </p>
          <button onClick={next} autoFocus>
            {round.index + 1 >= round.questions.length ? t('seeResults') : t('trivia.next')}
          </button>
        </div>
      )}
    </div>
  )
}
