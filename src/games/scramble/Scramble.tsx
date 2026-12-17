import { useState } from 'react'
import { useI18n } from '../../lib/context'
import type { Lang } from '../../lib/strings'
import { sample } from '../../lib/random'
import { getStats, recordResult } from '../../lib/stats'
import { CLUE_BANKS } from '../crossword/clues'
import DailyScramble from './DailyScramble'
import { freshWord, scramble, wordPoints, type WordState } from './word'
import WordView from './WordView'

const ROUND = 10

function makeRound(lang: Lang) {
  const pool = CLUE_BANKS[lang].filter((e) => e.answer.length >= 4)
  return sample(pool, ROUND).map((e) => ({ ...e, scrambled: scramble(e.answer) }))
}

export default function Scramble({ daily = false, date }: { daily?: boolean; date?: string }) {
  return daily ? <DailyScramble date={date} /> : <PracticeScramble />
}

function PracticeScramble() {
  const { lang, t } = useI18n()
  const [words, setWords] = useState(() => makeRound(lang))
  const [index, setIndex] = useState(0)
  const [word, setWord] = useState<WordState>(freshWord)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const change = (next: WordState) => {
    if (word.status === 'playing' && next.status === 'solved') setScore((s) => s + wordPoints(next))
    setWord(next)
  }

  const next = () => {
    if (index + 1 >= words.length) {
      recordResult('scramble', { won: score >= 60, score })
      setFinished(true)
      return
    }
    setIndex(index + 1)
    setWord(freshWord)
  }

  const restart = () => {
    setWords(makeRound(lang))
    setIndex(0)
    setWord(freshWord)
    setScore(0)
    setFinished(false)
  }

  if (finished) {
    return (
      <div className="game scramble">
        <div className="result-card">
          <h2>{t('points', { n: score })}</h2>
          <p className="muted">{t('scr.best', { b: Math.max(score, getStats('scramble').bestScore ?? 0), m: ROUND * 10 })}</p>
          <button onClick={restart}>{t('playAgain')}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="game scramble">
      <WordView w={words[index]} index={index} total={words.length} score={score} state={word} onChange={change} onNext={next} />
    </div>
  )
}
