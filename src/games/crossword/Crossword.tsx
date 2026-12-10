import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { formatTime, recordResult } from '../../lib/stats'
import { CLUE_BANK } from './clues'
import { generateCrossword, type Crossword as CW, type Direction, type PlacedWord } from './engine'

type Cell = { r: number; c: number }

function wordAt(cw: CW, cell: Cell, dir: Direction): PlacedWord | undefined {
  return cw.words.find((w) => {
    if (w.dir !== dir) return false
    if (dir === 'across') return w.row === cell.r && cell.c >= w.col && cell.c < w.col + w.answer.length
    return w.col === cell.c && cell.r >= w.row && cell.r < w.row + w.answer.length
  })
}

const cellsOf = (w: PlacedWord): Cell[] =>
  Array.from({ length: w.answer.length }, (_, k) => ({
    r: w.row + (w.dir === 'down' ? k : 0),
    c: w.col + (w.dir === 'across' ? k : 0),
  }))

export default function Crossword() {
  const [cw, setCw] = useState<CW>(() => generateCrossword(CLUE_BANK))
  const [entries, setEntries] = useState<string[][]>(() => cw.grid.map((row) => row.map(() => '')))
  const [cursor, setCursor] = useState<Cell>(() => ({ r: cw.words[0].row, c: cw.words[0].col }))
  const [dir, setDir] = useState<Direction>(cw.words[0].dir)
  const [checked, setChecked] = useState<Set<string>>(new Set()) // cells marked wrong by "check"
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const [seconds, setSeconds] = useState(0)
  const recordedFor = useRef<CW | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const done = useMemo(
    () => cw.grid.every((row, r) => row.every((v, c) => v === null || entries[r][c] === v)),
    [cw, entries],
  )
  const active = wordAt(cw, cursor, dir) ?? wordAt(cw, cursor, dir === 'across' ? 'down' : 'across')
  const activeCells = useMemo(() => new Set(active ? cellsOf(active).map((x) => `${x.r},${x.c}`) : []), [active])

  useEffect(() => {
    if (done) return
    const t = setInterval(() => setSeconds((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [done])

  // record the result once per puzzle (writing to localStorage is the external side effect)
  useEffect(() => {
    if (done && recordedFor.current !== cw) {
      recordedFor.current = cw
      recordResult('crossword', { won: revealed.size === 0, time: { variant: 'standard', seconds } })
    }
  }, [done, cw, revealed.size, seconds])

  const newPuzzle = () => {
    const next = generateCrossword(CLUE_BANK)
    setCw(next)
    setEntries(next.grid.map((row) => row.map(() => '')))
    setCursor({ r: next.words[0].row, c: next.words[0].col })
    setDir(next.words[0].dir)
    setChecked(new Set())
    setRevealed(new Set())
    setSeconds(0)
  }

  const isLetter = (r: number, c: number) => r >= 0 && c >= 0 && r < cw.rows && c < cw.cols && cw.grid[r][c] !== null

  const select = (cell: Cell) => {
    if (cell.r === cursor.r && cell.c === cursor.c) {
      const other = dir === 'across' ? 'down' : 'across'
      if (wordAt(cw, cell, other)) setDir(other)
    } else {
      setCursor(cell)
      if (!wordAt(cw, cell, dir)) setDir(dir === 'across' ? 'down' : 'across')
    }
    inputRef.current?.focus({ preventScroll: true })
  }

  const selectWord = (w: PlacedWord) => {
    setDir(w.dir)
    const firstEmpty = cellsOf(w).find((x) => !entries[x.r][x.c])
    setCursor(firstEmpty ?? { r: w.row, c: w.col })
    inputRef.current?.focus({ preventScroll: true })
  }

  const setLetter = (cell: Cell, letter: string) => {
    if (done) return
    setEntries((prev) => {
      const next = prev.map((row) => row.slice())
      next[cell.r][cell.c] = letter
      return next
    })
    setChecked((prev) => {
      const k = `${cell.r},${cell.c}`
      if (!prev.has(k)) return prev
      const n = new Set(prev)
      n.delete(k)
      return n
    })
  }

  const step = (delta: number) => {
    const dr = dir === 'down' ? delta : 0
    const dc = dir === 'across' ? delta : 0
    if (isLetter(cursor.r + dr, cursor.c + dc)) setCursor({ r: cursor.r + dr, c: cursor.c + dc })
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const k = e.key
    if (/^[a-zA-Z]$/.test(k)) {
      e.preventDefault()
      setLetter(cursor, k.toUpperCase())
      step(1)
    } else if (k === 'Backspace') {
      e.preventDefault()
      if (entries[cursor.r][cursor.c]) setLetter(cursor, '')
      else {
        const dr = dir === 'down' ? -1 : 0
        const dc = dir === 'across' ? -1 : 0
        if (isLetter(cursor.r + dr, cursor.c + dc)) {
          const prev = { r: cursor.r + dr, c: cursor.c + dc }
          setLetter(prev, '')
          setCursor(prev)
        }
      }
    } else if (k === 'Delete') {
      setLetter(cursor, '')
    } else if (k === ' ') {
      e.preventDefault()
      select(cursor)
    } else if (k === 'Tab' || k === 'Enter') {
      e.preventDefault()
      const ordered = [...cw.words].sort((a, b) => (a.dir === b.dir ? a.number - b.number : a.dir === 'across' ? -1 : 1))
      const i = active ? ordered.indexOf(active) : -1
      selectWord(ordered[(i + (e.shiftKey ? -1 : 1) + ordered.length) % ordered.length])
    } else if (k.startsWith('Arrow')) {
      e.preventDefault()
      const want: Direction = k === 'ArrowLeft' || k === 'ArrowRight' ? 'across' : 'down'
      if (want !== dir && wordAt(cw, cursor, want)) {
        setDir(want)
        return
      }
      const dr = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0
      const dc = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0
      let r = cursor.r + dr
      let c = cursor.c + dc
      while (r >= 0 && c >= 0 && r < cw.rows && c < cw.cols) {
        if (isLetter(r, c)) {
          setCursor({ r, c })
          break
        }
        r += dr
        c += dc
      }
    }
  }

  const check = (cells: Cell[]) => {
    const wrong = new Set(checked)
    cells.forEach(({ r, c }) => {
      if (entries[r][c] && entries[r][c] !== cw.grid[r][c]) wrong.add(`${r},${c}`)
    })
    setChecked(wrong)
  }

  const reveal = (cells: Cell[]) => {
    setEntries((prev) => {
      const next = prev.map((row) => row.slice())
      cells.forEach(({ r, c }) => (next[r][c] = cw.grid[r][c]!))
      return next
    })
    setRevealed((prev) => {
      const n = new Set(prev)
      cells.forEach(({ r, c }) => entries[r][c] !== cw.grid[r][c] && n.add(`${r},${c}`))
      return n
    })
    setChecked(new Set())
  }

  const allCells: Cell[] = cw.grid.flatMap((row, r) => row.flatMap((v, c) => (v ? [{ r, c }] : [])))

  const clueList = (d: Direction) =>
    cw.words
      .filter((w) => w.dir === d)
      .sort((a, b) => a.number - b.number)
      .map((w) => {
        const complete = cellsOf(w).every((x) => entries[x.r][x.c])
        return (
          <li key={`${d}${w.number}`} className={`${w === active ? 'active' : ''} ${complete ? 'complete' : ''}`} onClick={() => selectWord(w)}>
            <b>{w.number}</b> {w.clue} <span className="len">({w.answer.length})</span>
          </li>
        )
      })

  return (
    <div className="game crossword">
      <div className="toolbar">
        <div className="meta">
          <span>⏱ {formatTime(seconds)}</span>
        </div>
        <div className="actions">
          <button onClick={() => check(active ? cellsOf(active) : [])}>Check word</button>
          <button onClick={() => check(allCells)}>Check puzzle</button>
          <button onClick={() => reveal([cursor])}>Reveal letter</button>
          <button onClick={() => reveal(active ? cellsOf(active) : [])}>Reveal word</button>
          <button onClick={() => reveal(allCells)}>Reveal all</button>
          <button onClick={newPuzzle}>New puzzle</button>
        </div>
      </div>

      {active && (
        <div className="current-clue">
          <b>
            {active.number} {active.dir}
          </b>{' '}
          {active.clue}
        </div>
      )}

      <div className="crossword-layout">
        <div className="board-wrap">
        <div
          className="crossword-board"
          style={{ gridTemplateColumns: `repeat(${cw.cols}, var(--cw-cell))` }}
          aria-hidden
        >
          {cw.grid.flatMap((row, r) =>
            row.map((v, c) => {
              const k = `${r},${c}`
              if (v === null) return <div key={k} className="cw-cell block" />
              const cls = [
                'cw-cell',
                cursor.r === r && cursor.c === c ? 'cursor' : '',
                activeCells.has(k) ? 'in-word' : '',
                checked.has(k) ? 'wrong' : '',
                revealed.has(k) ? 'revealed' : '',
              ]
                .filter(Boolean)
                .join(' ')
              return (
                <div key={k} className={cls} onClick={() => select({ r, c })}>
                  {cw.numbers[r][c] && <span className="num">{cw.numbers[r][c]}</span>}
                  <span className="letter">{entries[r][c]}</span>
                </div>
              )
            }),
          )}
        </div>
        {/* All typing goes through this input so phone keyboards work too. */}
        <input
          ref={inputRef}
          className="cw-input"
          aria-label={active ? `${active.number} ${active.dir}: ${active.clue}` : 'Crossword input'}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value=""
          onKeyDown={onKeyDown}
          onChange={(e) => {
            const ch = e.target.value.slice(-1)
            if (/^[a-zA-Z]$/.test(ch)) {
              setLetter(cursor, ch.toUpperCase())
              step(1)
            }
          }}
        />
      </div>
        <div className="clues">
          <div>
            <h3>Across</h3>
            <ol>{clueList('across')}</ol>
          </div>
          <div>
            <h3>Down</h3>
            <ol>{clueList('down')}</ol>
          </div>
        </div>
      </div>

      {done && (
        <div className="banner success">
          {revealed.size ? 'Puzzle complete (with some help).' : `Solved in ${formatTime(seconds)}!`}{' '}
          <button onClick={newPuzzle}>New puzzle</button>
        </div>
      )}
    </div>
  )
}
