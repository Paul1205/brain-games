import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '../../lib/context'
import { dailySlot, dateKey, type DailyResult } from '../../lib/daily'
import { formatTime } from '../../lib/stats'
import { useDailyRun } from '../../lib/useDailyRun'
import { dailyScrambleWords, DAILY_WORDS } from './daily'
import { freshWord, markOf, scrambleShareGrid, wordPoints, type Mark, type WordState } from './word'
import WordView from './WordView'

/** Saved on every change, so a reload keeps the words done, the clue and letters taken, and the clock. */
interface Progress {
  index: number
  marks: Mark[]
  score: number
  seconds: number
  word: WordState
}

const MARKS = new Set(['clean', 'helped', 'skipped'])

function validProgress(p: Progress | undefined): p is Progress {
  if (!p || !Array.isArray(p.marks) || !p.word || typeof p.word !== 'object') return false
  const counts = [p.index, p.score, p.seconds, p.word.hints].every((n) => Number.isInteger(n) && n >= 0)
  return (
    counts &&
    p.index < DAILY_WORDS &&
    p.marks.length === p.index + (p.word.status === 'playing' ? 0 : 1) &&
    p.marks.every((m) => MARKS.has(m)) &&
    typeof p.word.guess === 'string' &&
    typeof p.word.clue === 'boolean' &&
    ['playing', 'solved', 'skipped'].includes(p.word.status)
  )
}

function dailyResult(marks: Mark[], seconds: number): DailyResult {
  const skipped = marks.filter((m) => m === 'skipped').length
  // any word not solved unaided counts as help, so only a clean sweep is "unaided" on the calendar
  const helps = marks.filter((m) => m !== 'clean').length
  return { seconds, mistakes: skipped, helps, grid: scrambleShareGrid(marks) }
}

export default function DailyScramble({ date }: { date?: string }) {
  const { lang, t } = useI18n()
  const words = useMemo(() => dailyScrambleWords(lang, date ?? dateKey()), [lang, date])
  const run = useDailyRun<Progress>({
    game: 'scramble',
    slot: dailySlot('scramble', lang),
    date,
    fingerprint: words.map((w) => w.answer).join(','),
    valid: validProgress,
  })
  const { result, saved: initial } = run
  const [index, setIndex] = useState(initial?.index ?? 0)
  const [marks, setMarks] = useState<Mark[]>(initial?.marks ?? [])
  const [score, setScore] = useState(initial?.score ?? 0)
  const [seconds, setSeconds] = useState(initial?.seconds ?? 0)
  const [word, setWord] = useState<WordState>(initial?.word ?? freshWord)
  const done = marks.length === DAILY_WORDS

  useEffect(() => {
    if (result || done) return
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [result, done])

  // keep everything as it happens; the last word records the day's result at once
  useEffect(() => {
    if (result) return
    if (done) run.record(dailyResult(marks, seconds))
    else run.save({ index, marks, score, seconds, word })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seconds are saved along with each change, and every 5 s
  }, [result, done, index, marks, score, word, Math.floor(seconds / 5)])

  const change = (next: WordState) => {
    if (word.status === 'playing' && next.status !== 'playing') {
      setMarks((m) => [...m, markOf(next)])
      if (next.status === 'solved') setScore((s) => s + wordPoints(next))
    }
    setWord(next)
  }

  const next = () => {
    if (index + 1 < DAILY_WORDS) {
      setIndex(index + 1)
      setWord(freshWord)
      return
    }
    const r = dailyResult(marks, seconds)
    run.finish(r, r.helps === 0)
  }

  if (result) {
    const squares = [...(result.grid ?? '')]
    return (
      <div className="game scramble">
        {run.banner}
        <ol className="trivia-review">
          {words.map((w, k) => (
            <li key={w.answer}>
              <span aria-hidden>{squares[k] ?? '⬜'}</span>
              <span>
                <b>{w.answer}</b> — {w.clue}
              </span>
            </li>
          ))}
        </ol>
        {run.card(t('scr.dailyScore', { c: DAILY_WORDS - result.mistakes, t: DAILY_WORDS }))}
      </div>
    )
  }

  return (
    <div className="game scramble">
      {run.banner}
      <WordView
        w={words[index]}
        index={index}
        total={DAILY_WORDS}
        score={score}
        state={word}
        onChange={change}
        onNext={next}
        extra={`⏱ ${formatTime(seconds)}`}
      />
    </div>
  )
}
