import { useCallback, useEffect, useMemo, useState } from 'react'
import { useI18n } from '../../lib/context'
import { formatTime, getStats, recordResult } from '../../lib/stats'
import { boxOf, colOf, findConflicts, generatePuzzle, rowOf, type Difficulty, type Puzzle } from './engine'

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert']

interface State {
  game: Puzzle
  values: number[]
  notes: number[] // bitmask of pencil marks per cell
  seconds: number
  mistakes: number
  hintsUsed: number
  done: boolean
}

function newState(difficulty: Difficulty): State {
  const game = generatePuzzle(difficulty)
  return {
    game,
    values: game.puzzle.slice(),
    notes: new Array(81).fill(0),
    seconds: 0,
    mistakes: 0,
    hintsUsed: 0,
    done: false,
  }
}

export default function Sudoku() {
  const { t } = useI18n()
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [s, setS] = useState<State>(() => newState('easy'))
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
      return { ...next, done: true }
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
        if (digit && values[selected] === digit) {
          if (digit !== p.game.solution[selected]) mistakes++
          // clear this digit from peers' pencil marks
          for (let j = 0; j < 81; j++) {
            if (rowOf(j) === rowOf(selected) || colOf(j) === colOf(selected) || boxOf(j) === boxOf(selected)) {
              notes[j] &= ~(1 << digit)
            }
          }
        }
        return finishIfSolved({ ...p, values, notes, mistakes })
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
      setSelected(target)
      return finishIfSolved({ ...p, values, notes, hintsUsed: p.hintsUsed + 1 })
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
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
  }, [input])

  const selValue = selected !== null ? s.values[selected] : 0
  const digitCounts = useMemo(() => {
    const counts = new Array(10).fill(0)
    s.values.forEach((v, i) => v && v === s.game.solution[i] && counts[v]++)
    return counts
  }, [s.values, s.game.solution])
  const best = getStats('sudoku').bestTimes?.[difficulty]

  return (
    <div className="game sudoku">
      <div className="toolbar">
        <div className="segmented" role="group" aria-label={t('sudoku.difficulty')}>
          {DIFFICULTIES.map((d) => (
            <button key={d} className={d === difficulty ? 'active' : ''} onClick={() => start(d)}>
              {t(`sudoku.${d}`)}
            </button>
          ))}
        </div>
        <div className="meta">
          <span>⏱ {formatTime(s.seconds)}</span>
          <span>{t('sudoku.mistakes', { n: s.mistakes })}</span>
          {best !== undefined && <span>{t('best', { b: formatTime(best) })}</span>}
        </div>
      </div>

      <div className="sudoku-board" role="grid" aria-label={t('sudoku.board')}>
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
        <button onClick={() => start(difficulty)}>{t('newPuzzle')}</button>
      </div>

      {s.done && (
        <div className="banner success">
          {t('sudoku.solved', { time: formatTime(s.seconds), m: s.mistakes, h: s.hintsUsed })}{' '}
          <button onClick={() => start(difficulty)}>{t('playAgain')}</button>
        </div>
      )}
    </div>
  )
}
