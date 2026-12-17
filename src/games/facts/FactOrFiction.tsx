import { useState } from 'react'
import { useI18n } from '../../lib/context'
import { loadSeen, pickRound, saveSeen } from '../../lib/rotation'
import { getStats, recordResult } from '../../lib/stats'
import { FACT_CARDS } from './facts'

const ROUND = 10

/** Cards this device hasn't been shown yet, so all of them come up before any repeats. */
function makeRound() {
  const { picked, seen } = pickRound(FACT_CARDS, loadSeen('facts'), ROUND)
  saveSeen('facts', seen)
  return picked
}

export default function FactOrFiction() {
  const { lang, t } = useI18n()
  const [cards, setCards] = useState(makeRound)
  const [index, setIndex] = useState(0)
  const [guess, setGuess] = useState<boolean | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [best, setBest] = useState(() => getStats('facts').bestScore ?? 0)

  const card = cards[index]

  const answer = (g: boolean) => {
    if (guess !== null) return
    setGuess(g)
    if (g === card.isFact) setScore((s) => s + 1)
  }

  const next = () => {
    if (index + 1 >= cards.length) {
      const stats = recordResult('facts', { won: score >= 7, score })
      setBest(stats.bestScore ?? 0)
      setFinished(true)
    } else {
      setIndex(index + 1)
      setGuess(null)
    }
  }

  const restart = () => {
    setCards(makeRound())
    setIndex(0)
    setGuess(null)
    setScore(0)
    setFinished(false)
  }

  if (finished) {
    const verdict = score === ROUND ? t('facts.v10') : score >= 8 ? t('facts.v8') : score >= 5 ? t('facts.v5') : t('facts.v0')
    return (
      <div className="game facts">
        <div className="result-card">
          <h2>
            {score}/{ROUND}
          </h2>
          <p>{verdict}</p>
          <p className="muted">{t('facts.best', { b: best, n: ROUND })}</p>
          <button onClick={restart}>{t('playAgain')}</button>
        </div>
      </div>
    )
  }

  const [statement, explanation] = card[lang]
  const right = guess !== null && guess === card.isFact
  return (
    <div className="game facts">
      <div className="toolbar">
        <div className="meta">
          <span>{t('facts.card', { i: index + 1, n: cards.length })}</span>
          <span>{t('score', { n: score })}</span>
        </div>
      </div>
      <div className={`fact-card ${guess === null ? '' : right ? 'correct' : 'incorrect'}`}>
        <p className="statement">{lang === 'ro' ? `„${statement}”` : `“${statement}”`}</p>
        {guess !== null && (
          <div className="reveal">
            <p className="verdict">
              {right ? '✅' : '❌'} <b>{t(card.isFact ? 'facts.isFact' : 'facts.isFiction')}</b>
            </p>
            <p className="explanation">
              <span className="star">★</span> {explanation}
            </p>
          </div>
        )}
      </div>
      {guess === null ? (
        <div className="options two">
          <button className="option fact-btn" onClick={() => answer(true)}>
            {t('facts.fact')}
          </button>
          <button className="option fiction-btn" onClick={() => answer(false)}>
            {t('facts.fiction')}
          </button>
        </div>
      ) : (
        <div className="feedback">
          <button onClick={next} autoFocus>
            {index + 1 >= cards.length ? t('seeResults') : t('facts.next')}
          </button>
        </div>
      )}
    </div>
  )
}
