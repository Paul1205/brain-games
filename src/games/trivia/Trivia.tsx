import { useEffect, useState } from 'react'
import { sample, shuffle } from '../../lib/random'
import { getStats, recordResult } from '../../lib/stats'
import { CATEGORIES, QUESTIONS, type Category, type Question } from './questions'

const ROUND = 10
const SECONDS = 20

interface Round {
  questions: (Question & { options: string[] })[]
  index: number
  score: number
  correct: number
  streak: number
  picked: string | null
  timeLeft: number
}

function makeRound(cat: Category | 'All'): Round {
  const pool = cat === 'All' ? QUESTIONS : QUESTIONS.filter((q) => q.category === cat)
  return {
    questions: sample(pool, ROUND).map((q) => ({ ...q, options: shuffle(q.answers) })),
    index: 0,
    score: 0,
    correct: 0,
    streak: 0,
    picked: null,
    timeLeft: SECONDS,
  }
}

export default function Trivia() {
  const [category, setCategory] = useState<Category | 'All' | null>(null)
  const [round, setRound] = useState<Round | null>(null)
  const [finished, setFinished] = useState(false)

  const q = round?.questions[round.index]
  const answered = round?.picked !== null

  useEffect(() => {
    if (!round || answered || finished) return
    const t = setTimeout(() => {
      setRound((r) => {
        if (!r || r.picked !== null) return r
        if (r.timeLeft <= 1) return { ...r, timeLeft: 0, picked: '', streak: 0 } // timed out
        return { ...r, timeLeft: r.timeLeft - 1 }
      })
    }, 1000)
    return () => clearTimeout(t)
  }, [round, answered, finished])

  const begin = (cat: Category | 'All') => {
    setCategory(cat)
    setRound(makeRound(cat))
    setFinished(false)
  }

  const pick = (option: string) => {
    setRound((r) => {
      if (!r || r.picked !== null) return r
      const right = option === r.questions[r.index].answers[0]
      // 100 base + up to 100 speed bonus, x1.5 once you're on a 3+ streak
      const streak = right ? r.streak + 1 : 0
      const points = right ? Math.round((100 + (r.timeLeft / SECONDS) * 100) * (streak >= 3 ? 1.5 : 1)) : 0
      return { ...r, picked: option, score: r.score + points, correct: r.correct + (right ? 1 : 0), streak }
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
        <p className="lead">
          {ROUND} questions, {SECONDS} seconds each. Faster answers earn more points, and a streak of three or more
          multiplies your score.
        </p>
        {best ? <p className="muted">Your best score: {best}</p> : null}
        <div className="choice-grid">
          <button className="choice" onClick={() => begin('All')}>
            🎲 Mixed bag
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} className="choice" onClick={() => begin(c)}>
              {c}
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
          <h2>{round.score} points</h2>
          <p>
            {round.correct} of {round.questions.length} correct
            {round.correct === round.questions.length ? ' — perfect round!' : ''}
          </p>
          <div className="actions">
            <button onClick={() => begin(category)}>Play again</button>
            <button onClick={() => setRound(null)}>Change category</button>
          </div>
        </div>
      </div>
    )
  }

  const correct = q!.answers[0]
  return (
    <div className="game trivia">
      <div className="toolbar">
        <div className="meta">
          <span>
            Question {round.index + 1}/{round.questions.length}
          </span>
          <span>{q!.category}</span>
          <span>Score: {round.score}</span>
          {round.streak >= 3 && <span className="streak">🔥 {round.streak} streak</span>}
        </div>
      </div>
      <div className="timer-bar">
        <div style={{ width: `${(round.timeLeft / SECONDS) * 100}%` }} />
      </div>
      <h2 className="question">{q!.question}</h2>
      <div className="options">
        {q!.options.map((o) => {
          const cls = answered ? (o === correct ? 'correct' : o === round.picked ? 'incorrect' : 'dim') : ''
          return (
            <button key={o} className={`option ${cls}`} onClick={() => pick(o)} disabled={answered}>
              {o}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className="feedback">
          <p>
            {round.picked === correct ? '✅ Correct!' : round.picked === '' ? `⏰ Time's up! It's ${correct}.` : `❌ It's ${correct}.`}
            {q!.note ? ` ${q!.note}` : ''}
          </p>
          <button onClick={next} autoFocus>
            {round.index + 1 >= round.questions.length ? 'See results' : 'Next question'}
          </button>
        </div>
      )}
    </div>
  )
}
