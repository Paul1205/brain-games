import { useCallback, useState } from 'react'
import { useI18n } from '../../lib/context'
import { shuffle } from '../../lib/random'
import { getStats, recordResult } from '../../lib/stats'
import DailyTrivia from './DailyTrivia'
import { CATEGORIES, QUESTIONS, type CategoryId } from './questions'
import QuestionView from './QuestionView'
import { answer, fiftyFifty, newRound, nextQuestion, SECONDS, useCategoryTally, useQuestionTimer, type Round } from './round'
import { loadSeen, pickRound, saveSeen } from '../../lib/rotation'

const ROUND = 10

function makeRound(cat: CategoryId | 'all'): Round {
  const pool = cat === 'all' ? QUESTIONS : QUESTIONS.filter((q) => q.c === cat)
  const { picked, seen } = pickRound(pool, loadSeen('trivia'), ROUND)
  saveSeen('trivia', seen)
  return newRound(
    picked.map((q) => ({ ...q, order: shuffle([0, 1, 2, 3]) })),
    { lifeline: true },
  )
}

export default function Trivia({ daily = false, date }: { daily?: boolean; date?: string }) {
  return daily ? <DailyTrivia date={date} /> : <PracticeTrivia />
}

function PracticeTrivia() {
  const { t } = useI18n()
  const [category, setCategory] = useState<CategoryId | 'all' | null>(null)
  const [round, setRound] = useState<Round | null>(null)
  const [finished, setFinished] = useState(false)

  useQuestionTimer(round, setRound, finished)
  useCategoryTally(round)
  const pick = useCallback((i: number) => setRound((r) => r && answer(r, i)), [])

  const begin = (cat: CategoryId | 'all') => {
    setCategory(cat)
    setRound(makeRound(cat))
    setFinished(false)
  }

  const next = () => {
    if (!round) return
    if (round.index + 1 >= round.questions.length) {
      recordResult('trivia', { won: round.correct >= Math.ceil(round.questions.length * 0.7), score: round.score })
      setFinished(true)
    } else {
      setRound(nextQuestion(round))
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

  return (
    <div className="game trivia">
      <QuestionView round={round} onPick={pick} onNext={next} onFiftyFifty={() => setRound((r) => r && fiftyFifty(r))} />
    </div>
  )
}
