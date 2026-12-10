import { useState } from 'react'
import { sample } from '../../lib/random'
import { getStats, recordResult } from '../../lib/stats'
import { FACT_CARDS } from './facts'

const ROUND = 10

export default function FactOrFiction() {
  const [cards, setCards] = useState(() => sample(FACT_CARDS, ROUND))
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
    setCards(sample(FACT_CARDS, ROUND))
    setIndex(0)
    setGuess(null)
    setScore(0)
    setFinished(false)
  }

  if (finished) {
    const verdict =
      score === ROUND ? 'Flawless. Nobody fools you.' : score >= 8 ? 'Sharp instincts.' : score >= 5 ? 'Not bad — a few myths got you.' : 'The myths won this round.'
    return (
      <div className="game facts">
        <div className="result-card">
          <h2>
            {score}/{ROUND}
          </h2>
          <p>{verdict}</p>
          <p className="muted">Best: {best}/{ROUND}</p>
          <button onClick={restart}>Play again</button>
        </div>
      </div>
    )
  }

  const right = guess !== null && guess === card.isFact
  return (
    <div className="game facts">
      <div className="toolbar">
        <div className="meta">
          <span>
            Card {index + 1}/{cards.length}
          </span>
          <span>Score: {score}</span>
        </div>
      </div>
      <div className={`fact-card ${guess === null ? '' : right ? 'correct' : 'incorrect'}`}>
        <p className="statement">“{card.statement}”</p>
        {guess !== null && (
          <div className="reveal">
            <p className="verdict">
              {right ? '✅' : '❌'} It's <b>{card.isFact ? 'a fact' : 'fiction'}</b>.
            </p>
            <p className="explanation">
              <span className="star">★</span> {card.explanation}
            </p>
          </div>
        )}
      </div>
      {guess === null ? (
        <div className="options two">
          <button className="option fact-btn" onClick={() => answer(true)}>
            Fact
          </button>
          <button className="option fiction-btn" onClick={() => answer(false)}>
            Fiction
          </button>
        </div>
      ) : (
        <div className="feedback">
          <button onClick={next} autoFocus>
            {index + 1 >= cards.length ? 'See results' : 'Next card'}
          </button>
        </div>
      )}
    </div>
  )
}
