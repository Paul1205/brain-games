import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../lib/context'
import DailyBanner from '../../lib/DailyBanner'
import SolvedCard from '../../lib/SolvedCard'
import { launchConfetti } from '../../lib/confetti'
import { clearProgress, dailyRng, dateKey, getDailyResult, loadProgress, saveDailyResult, saveProgress, type DailyResult } from '../../lib/daily'
import type { Rng } from '../../lib/random'
import { formatTime, getStats, recordResult } from '../../lib/stats'
import { HINTED, MISTAKE, sudokuShareGrid } from './shareGrid'
import { dailyDifficulty } from './daily'
import { boxOf, colOf, findConflicts, generatePuzzle, rowOf, type Difficulty, type Puzzle } from './engine'

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert']

interface State {
  game: Puzzle
  values: number[]
  notes: number[] // bitmask of pencil marks per cell
  seconds: number
  mistakes: number
  hintsUsed: number
  /** per 3×3 box: HINTED / MISTAKE bits, for the share picture */
  boxMarks: number[]
  done: boolean
  /** solved just now in this session (not reopened already solved): show the celebration */
  celebrate: boolean
}

function newState(difficulty: Difficulty, rng?: Rng): State {
  const game = generatePuzzle(difficulty, rng)
  return {
    game,
    values: game.puzzle.slice(),
    notes: new Array(81).fill(0),
    seconds: 0,
    mistakes: 0,
    hintsUsed: 0,
    boxMarks: new Array(9).fill(0),
    done: false,
    celebrate: false,
  }
}

/** What's saved while a daily puzzle is in progress, so a reload picks up where you left off. */
type Progress = Pick<State, 'values' | 'notes' | 'seconds' | 'mistakes' | 'hintsUsed'> & { boxMarks?: number[] }

/** Identifies the exact puzzle, so progress saved for a different one is never applied. */
const fingerprint = (st: State) => st.game.puzzle.join('')

function validProgress(st: State, p: Progress | undefined): p is Progress {
  if (!p || !Array.isArray(p.values) || !Array.isArray(p.notes) || p.values.length !== 81 || p.notes.length !== 81) return false
  // every given must still be in place, and every value must be 0–9
  return p.values.every((v, i) => Number.isInteger(v) && v >= 0 && v <= 9 && (!st.game.puzzle[i] || v === st.game.puzzle[i]))
}

/** Today's puzzle: finished if already solved on this device, otherwise resumed from saved progress. */
function dailyState(key: string, saved: DailyResult | undefined, progressSlot: string): State {
  const st = newState(dailyDifficulty(key), dailyRng('sudoku', key))
  if (saved) {
    return { ...st, values: st.game.solution.slice(), seconds: saved.seconds, mistakes: saved.mistakes, hintsUsed: saved.helps, done: true }
  }
  const p = loadProgress<Progress>(progressSlot, key, fingerprint(st))
  if (!validProgress(st, p)) return st
  // boxMarks arrived later; progress saved before it simply shares as all green
  const boxMarks =
    Array.isArray(p.boxMarks) && p.boxMarks.length === 9 && p.boxMarks.every((m) => Number.isInteger(m)) ? p.boxMarks : st.boxMarks
  return { ...st, values: p.values, notes: p.notes, seconds: p.seconds | 0, mistakes: p.mistakes | 0, hintsUsed: p.hintsUsed | 0, boxMarks }
}

export default function Sudoku({ daily = false, date }: { daily?: boolean; date?: string }) {
  const { t } = useI18n()
  // fixed when the page opens, so playing past midnight keeps the same puzzle
  // the puzzle's day: today, or a past day opened from the archive
  const [today] = useState(() => date ?? dateKey())
  // an archive puzzle keeps its own in-progress save, so it never replaces today's
  const progressSlot = date ? 'sudoku:archive' : 'sudoku'
  const [difficulty, setDifficulty] = useState<Difficulty>(daily ? dailyDifficulty(today) : 'easy')
  const [saved] = useState(() => (daily ? getDailyResult('sudoku', today) : undefined))
  const [s, setS] = useState<State>(() => (daily ? dailyState(today, saved, progressSlot) : newState('easy')))
  const dailyResult: DailyResult | undefined =
    daily && s.done
      ? saved ?? { seconds: s.seconds, mistakes: s.mistakes, helps: s.hintsUsed, grid: sudokuShareGrid(s.boxMarks), ...(date && { late: true }) }
      : undefined
  const celebratedFor = useRef<Puzzle | null>(null)
  useEffect(() => {
    if (s.celebrate && celebratedFor.current !== s.game) {
      celebratedFor.current = s.game
      launchConfetti()
    }
  }, [s.celebrate, s.game])

  // persist today's result (first completion only — saveDailyResult ignores repeats)
  useEffect(() => {
    if (dailyResult) saveDailyResult('sudoku', today, dailyResult)
  }, [dailyResult?.seconds, today]) // eslint-disable-line react-hooks/exhaustive-deps

  // save progress on every move and every second of the timer; drop it once solved
  useEffect(() => {
    if (!daily) return
    if (s.done) clearProgress(progressSlot)
    else {
      const { values, notes, seconds, mistakes, hintsUsed, boxMarks } = s
      saveProgress<Progress>(progressSlot, today, fingerprint(s), { values, notes, seconds, mistakes, hintsUsed, boxMarks })
    }
  }, [daily, today, s, progressSlot])
  const [selected, setSelected] = useState<number | null>(null)
  const [noteMode, setNoteMode] = useState(false)
  const [showMistakes, setShowMistakes] = useState(true)

  const givens = s.game.puzzle
  const conflicts = useMemo(() => findConflicts(s.values), [s.values])

  useEffect(() => {
    if (s.done) return
    const t = setInterval(() => setS((p) => (p.done ? p : { ...p, seconds: p.seconds + 1 })), 1000)
    return () => clearInterval(t)
  }, [s.done])

  const start = (d: Difficulty) => {
    setDifficulty(d)
    setS(newState(d))
    setSelected(null)
  }

  const finishIfSolved = (next: State): State => {
    if (!next.done && next.values.every((v, i) => v === next.game.solution[i])) {
      recordResult('sudoku', { won: true, time: { variant: next.game.difficulty, seconds: next.seconds } })
      return { ...next, done: true, celebrate: true }
    }
    return next
  }

  const input = useCallback(
    (digit: number) => {
      if (selected === null) return
      setS((p) => {
        if (p.done || p.game.puzzle[selected]) return p
        if (noteMode && digit) {
          if (p.values[selected]) return p
          const notes = p.notes.slice()
          notes[selected] ^= 1 << digit
          return { ...p, notes }
        }
        const values = p.values.slice()
        const notes = p.notes.slice()
        values[selected] = values[selected] === digit ? 0 : digit
        notes[selected] = 0
        let mistakes = p.mistakes
        let boxMarks = p.boxMarks
        if (digit && values[selected] === digit) {
          if (digit !== p.game.solution[selected]) {
            mistakes++
            boxMarks = boxMarks.slice()
            boxMarks[boxOf(selected)] |= MISTAKE
          }
          // clear this digit from peers' pencil marks
          for (let j = 0; j < 81; j++) {
            if (rowOf(j) === rowOf(selected) || colOf(j) === colOf(selected) || boxOf(j) === boxOf(selected)) {
              notes[j] &= ~(1 << digit)
            }
          }
        }
        return finishIfSolved({ ...p, values, notes, mistakes, boxMarks })
      })
    },
    [selected, noteMode],
  )

  const hint = () => {
    setS((p) => {
      if (p.done) return p
      // prefer the selected cell if it's wrong/empty, else a random empty or wrong cell
      const wrong = (i: number) => !p.game.puzzle[i] && p.values[i] !== p.game.solution[i]
      let target = selected !== null && wrong(selected) ? selected : -1
      if (target === -1) {
        const candidates = p.values.map((_, i) => i).filter(wrong)
        if (!candidates.length) return p
        target = candidates[Math.floor(Math.random() * candidates.length)]
      }
      const values = p.values.slice()
      values[target] = p.game.solution[target]
      const notes = p.notes.slice()
      notes[target] = 0
      const boxMarks = p.boxMarks.slice()
      boxMarks[boxOf(target)] |= HINTED
      setSelected(target)
      return finishIfSolved({ ...p, values, notes, boxMarks, hintsUsed: p.hintsUsed + 1 })
    })
  }

  // The keyboard listener is attached once and always calls the latest `input`, updated as soon as a
  // render commits: re-subscribing in an effect could leave a key pressed right after a click
  // talking to the previous selection (effects can run a frame later than the click's render).
  const latestInput = useRef(input)
  useLayoutEffect(() => {
    latestInput.current = input
  }, [input])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const input = latestInput.current
      if (/^[1-9]$/.test(e.key)) input(Number(e.key))
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') input(0)
      else if (e.key === 'n' || e.key === 'N') setNoteMode((m) => !m)
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        setSelected((cur) => {
          const i = cur ?? 40
          const r = rowOf(i)
          const c = colOf(i)
          if (e.key === 'ArrowUp') return ((r + 8) % 9) * 9 + c
          if (e.key === 'ArrowDown') return ((r + 1) % 9) * 9 + c
          if (e.key === 'ArrowLeft') return r * 9 + ((c + 8) % 9)
          return r * 9 + ((c + 1) % 9)
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const selValue = selected !== null ? s.values[selected] : 0
  const digitCounts = useMemo(() => {
    const counts = new Array(10).fill(0)
    s.values.forEach((v, i) => v && v === s.game.solution[i] && counts[v]++)
    return counts
  }, [s.values, s.game.solution])
  const best = getStats('sudoku').bestTimes?.[difficulty]

  return (
    <div className="game sudoku">
      {daily && <DailyBanner game="sudoku" slot="sudoku" dateKey={today} result={dailyResult} archive={Boolean(date)} />}
      <div className="toolbar">
        {daily ? (
          <span className="muted">{t(`sudoku.${dailyDifficulty(today)}`)}</span>
        ) : (
        <div className="segmented" role="group" aria-label={t('sudoku.difficulty')}>
          {DIFFICULTIES.map((d) => (
            <button key={d} className={d === difficulty ? 'active' : ''} onClick={() => start(d)}>
              {t(`sudoku.${d}`)}
            </button>
          ))}
        </div>
        )}
        <div className="meta">
          <span>⏱ {formatTime(s.seconds)}</span>
          <span>{t('sudoku.mistakes', { n: s.mistakes })}</span>
          {best !== undefined && <span>{t('best', { b: formatTime(best) })}</span>}
        </div>
      </div>

      <div className="sudoku-board" role="group" aria-label={t('sudoku.board')}>
        {s.values.map((v, i) => {
          const sel = selected
          const related =
            sel !== null && (rowOf(i) === rowOf(sel) || colOf(i) === colOf(sel) || boxOf(i) === boxOf(sel))
          const cls = [
            'cell',
            givens[i] ? 'given' : 'entry',
            i === sel ? 'selected' : '',
            related && i !== sel ? 'related' : '',
            v && v === selValue && i !== sel ? 'same' : '',
            showMistakes && !givens[i] && v && v !== s.game.solution[i] ? 'wrong' : '',
            conflicts.has(i) ? 'conflict' : '',
            colOf(i) % 3 === 2 && colOf(i) !== 8 ? 'box-right' : '',
            rowOf(i) % 3 === 2 && rowOf(i) !== 8 ? 'box-bottom' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <button key={i} className={cls} onClick={() => setSelected(i)} aria-label={`${t('sudoku.cell', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${v || t('sudoku.empty')}`}>
              {v ? (
                v
              ) : s.notes[i] ? (
                <span className="notes">
                  {Array.from({ length: 9 }, (_, d) => (
                    <span key={d}>{s.notes[i] & (1 << (d + 1)) ? d + 1 : ''}</span>
                  ))}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <div className="numpad">
        {Array.from({ length: 9 }, (_, d) => d + 1).map((d) => (
          <button key={d} onClick={() => input(d)} disabled={digitCounts[d] >= 9} title={t('sudoku.left', { n: 9 - digitCounts[d] })}>
            {d}
          </button>
        ))}
      </div>
      <div className="actions">
        <button onClick={() => input(0)}>{t('sudoku.erase')}</button>
        <button className={noteMode ? 'active' : ''} onClick={() => setNoteMode((m) => !m)}>
          {t(noteMode ? 'sudoku.notesOn' : 'sudoku.notesOff')} <kbd>N</kbd>
        </button>
        <button onClick={hint}>{t('sudoku.hint')}</button>
        <label className="toggle">
          <input type="checkbox" checked={showMistakes} onChange={(e) => setShowMistakes(e.target.checked)} /> {t('highlightMistakes')}
        </label>
        {!daily && <button onClick={() => start(difficulty)}>{t('newPuzzle')}</button>}
      </div>

      {s.done && !daily && (
        <div className="banner success">
          {t('sudoku.solved', { time: formatTime(s.seconds), m: s.mistakes, h: s.hintsUsed })}{' '}
          <button onClick={() => start(difficulty)}>{t('playAgain')}</button>
        </div>
      )}
      {s.done && s.celebrate && (
        <SolvedCard
          daily={dailyResult && { game: 'sudoku', slot: 'sudoku', dateKey: today, result: dailyResult, archive: Boolean(date) }}
          seconds={s.seconds}
          detail={`${t('sudoku.mistakes', { n: s.mistakes })} · ${t('daily.hints', { n: s.hintsUsed })}`}
          onNewPuzzle={daily ? undefined : () => start(difficulty)}
          onClose={() => setS((p) => ({ ...p, celebrate: false }))}
        />
      )}
    </div>
  )
}
