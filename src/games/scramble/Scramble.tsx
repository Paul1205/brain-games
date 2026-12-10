import { useEffect, useRef, useState, type FormEvent } from 'react'
import { sample, shuffle } from '../../lib/random'
import { getStats, recordResult } from '../../lib/stats'
import { CLUE_BANK } from '../crossword/clues'

const ROUND = 10
const POOL = CLUE_BANK.filter((e) => e.answer.length >= 4)

function scramble(word: string): string {
  if (new Set(word).size < 2) return word
  let s = word
  while (s === word) s = shuffle(word.split('')).join('')
  return s
}

function makeRound() {
  return sample(POOL, ROUND).map((e) => ({ ...e, scrambled: scramble(e.answer) }))
}

export default function Scramble() {
  const [words, setWords] = useState(makeRound)
  const [index, setIndex] = useState(0)
  const [guess, setGuess] = useState('')
  const [hints, setHints] = useState(0) // letters revealed for current word
  const [showClue, setShowClue] = useState(false)
  const [status, setStatus] = useState<'playing' | 'solved' | 'skipped'>('playing')
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [shake, setShake] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const w = words[index]

  useEffect(() => {
    if (status === 'playing') inputRef.current?.focus()
  }, [index, status])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (status !== 'playing') return
    if (guess.trim().toUpperCase() === w.answer) {
      // 10 points, -2 for the clue, -2 per revealed letter, minimum 1
      setScore((s) => s + Math.max(1, 10 - (showClue ? 2 : 0) - hints * 2))
      setStatus('solved')
    } else {
      setShake(true)
      setTimeout(() => setShake(false), 400)
    }
  }

  const revealLetter = () => {
    const n = Math.min(hints + 1, w.answer.length - 1)
    setHints(n)
    setGuess(w.answer.slice(0, n))
    inputRef.current?.focus()
  }

  const next = () => {
    if (index + 1 >= words.length) {
      recordResult('scramble', { won: score >= 60, score })
      setFinished(true)
      return
    }
    setIndex(index + 1)
    setGuess('')
    setHints(0)
    setShowClue(false)
    setStatus('playing')
  }

  const restart = () => {
    setWords(makeRound())
    setIndex(0)
    setGuess('')
    setHints(0)
    setShowClue(false)
    setStatus('playing')
    setScore(0)
    setFinished(false)
  }

  if (finished) {
    return (
      <div className="game scramble">
        <div className="result-card">
          <h2>{score} points</h2>
          <p className="muted">Best: {Math.max(score, getStats('scramble').bestScore ?? 0)} (max {ROUND * 10})</p>
          <button onClick={restart}>Play again</button>
        </div>
      </div>
    )
  }

  return (
    <div className="game scramble">
      <div className="toolbar">
        <div className="meta">
          <span>
            Word {index + 1}/{words.length}
          </span>
          <span>Score: {score}</span>
        </div>
      </div>
      <div className="tiles" aria-label={`Scrambled letters: ${w.scrambled.split('').join(' ')}`}>
        {(status === 'playing' ? w.scrambled : w.answer).split('').map((ch, i) => (
          <span key={i} className={`tile ${status !== 'playing' ? 'solved' : ''}`}>
            {ch}
          </span>
        ))}
      </div>
      {showClue || status !== 'playing' ? <p className="clue">💡 {w.clue}</p> : null}

      {status === 'playing' ? (
        <>
          <form onSubmit={submit} className={`guess-form ${shake ? 'shake' : ''}`}>
            <input
              ref={inputRef}
              value={guess}
              onChange={(e) => setGuess(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
              maxLength={w.answer.length}
              placeholder={`${w.answer.length} letters`}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Your answer"
            />
            <button type="submit">Guess</button>
          </form>
          <div className="actions">
            <button onClick={() => setShowClue(true)} disabled={showClue}>
              Show clue (−2)
            </button>
            <button onClick={revealLetter} disabled={hints >= w.answer.length - 1}>
              Reveal letter (−2)
            </button>
            <button onClick={() => setStatus('skipped')}>Give up</button>
          </div>
        </>
      ) : (
        <div className="feedback">
          <p>{status === 'solved' ? '✅ Nice!' : `The word was ${w.answer}.`}</p>
          <button onClick={next} autoFocus>
            {index + 1 >= words.length ? 'See results' : 'Next word'}
          </button>
        </div>
      )}
    </div>
  )
}
