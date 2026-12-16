import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useI18n } from '../../lib/context'
import DailyBanner from '../../lib/DailyBanner'
import SolvedCard from '../../lib/SolvedCard'
import { launchConfetti } from '../../lib/confetti'
import { classicShareGrid, miniShareGrid } from './shareGrid'
import { clearProgress, dailyRng, dateKey, getDailyResult, loadProgress, saveDailyResult, saveProgress, type DailyResult } from '../../lib/daily'
import { formatTime, recordResult } from '../../lib/stats'
import { CLUE_BANKS } from './clues'
import { dailyMiniIndex, miniPuzzle, randomMiniIndex } from '../mini/mini'
import { generateCrossword, type Crossword as CW, type Direction, type PlacedWord } from './engine'

type Cell = { r: number; c: number }

/** 'classic': a fresh criss-cross grid every game. 'mini': a dense 5×5 or 6×6 grid from a fixed pool. */
export type CrosswordVariant = 'classic' | 'mini'

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

/** Maps a typed character to A–Z, folding diacritics (ș→S, ă→A, ...) as Romanian crosswords do. */
function toLetter(ch: string): string | null {
  const plain = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  return /^[A-Z]$/.test(plain) ? plain : null
}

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

/** Clue order used by Tab and by the auto-jump: across clues first, then down, each by number. */
const inClueOrder = (words: PlacedWord[]) =>
  [...words].sort((a, b) => (a.dir === b.dir ? a.number - b.number : a.dir === 'across' ? -1 : 1))

/** What's saved while a daily crossword is in progress, so a reload picks up where you left off. */
interface Progress {
  entries: string[][]
  seconds: number
  revealed: string[]
  checked: string[]
}

/** Identifies the exact grid, so progress saved for a different puzzle is never applied. */
const fingerprint = (cw: CW) => cw.grid.map((row) => row.map((v) => v ?? '.').join('')).join('/')

function validProgress(cw: CW, p: Progress | undefined): p is Progress {
  if (!p || !Array.isArray(p.entries) || p.entries.length !== cw.rows) return false
  if (!Array.isArray(p.revealed) || !Array.isArray(p.checked)) return false
  return p.entries.every(
    (row, r) =>
      Array.isArray(row) &&
      row.length === cw.cols &&
      row.every((v, c) => v === '' || (cw.grid[r][c] !== null && typeof v === 'string' && /^[A-Z]$/.test(v))),
  )
}

export default function Crossword({
  daily = false,
  date,
  variant = 'classic',
}: {
  daily?: boolean
  /** A past daily from the archive (YYYY-MM-DD). */
  date?: string
  variant?: CrosswordVariant
}) {
  const { lang, t } = useI18n()
  const bank = CLUE_BANKS[lang]
  const mini = variant === 'mini'
  const game = mini ? 'mini' : 'crossword'
  // Daily crosswords differ by language (different word banks), so each language has its own series.
  const slot = `${game}-${lang}`
  // the puzzle's day: today, or a past day opened from the archive
  const [today] = useState(() => date ?? dateKey())
  // an archive puzzle keeps its own in-progress save, so it never replaces today's
  const progressSlot = date ? `${slot}:archive` : slot
  const [saved] = useState(() => (daily ? getDailyResult(slot, today) : undefined))
  // which pool puzzle the mini is showing (unused for classic)
  const [miniIndex, setMiniIndex] = useState(() => (daily ? dailyMiniIndex(lang, today) : randomMiniIndex(lang, today)))
  const [cw, setCw] = useState<CW>(() =>
    mini ? miniPuzzle(lang, miniIndex) : generateCrossword(bank, daily ? { rng: dailyRng('crossword', today, lang) } : {}),
  )
  // Phones and tablets get an on-screen keyboard instead of the system one, which would cover the grid.
  const [touch] = useState(() => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)
  const [showMistakes, setShowMistakes] = useState(true)
  // today's unfinished daily, if one was saved on this device
  const [progress] = useState(() => {
    if (!daily || saved) return undefined
    const p = loadProgress<Progress>(progressSlot, today, fingerprint(cw))
    return validProgress(cw, p) ? p : undefined
  })
  const [entries, setEntries] = useState<string[][]>(
    () => progress?.entries ?? cw.grid.map((row) => row.map((v) => (saved && v) || '')),
  )
  const [cursor, setCursor] = useState<Cell>(() => ({ r: cw.words[0].row, c: cw.words[0].col }))
  const [dir, setDir] = useState<Direction>(cw.words[0].dir)
  const [checked, setChecked] = useState<Set<string>>(() => new Set(progress?.checked)) // cells marked wrong by "check"
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set(progress?.revealed))
  const [seconds, setSeconds] = useState(saved?.seconds ?? progress?.seconds ?? 0)
  const recordedFor = useRef<CW | null>(null)
  // the puzzle whose "solved" card was closed
  const [dismissedFor, setDismissedFor] = useState<CW | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const shareGrid = mini ? miniShareGrid : classicShareGrid
  const done = useMemo(
    () => cw.grid.every((row, r) => row.every((v, c) => v === null || entries[r][c] === v)),
    [cw, entries],
  )
  const active = wordAt(cw, cursor, dir) ?? wordAt(cw, cursor, dir === 'across' ? 'down' : 'across')
  const activeCells = useMemo(() => new Set(active ? cellsOf(active).map((x) => `${x.r},${x.c}`) : []), [active])

  // with a physical keyboard you can start typing straight away
  useEffect(() => {
    if (!touch) inputRef.current?.focus({ preventScroll: true })
  }, [touch])

  useEffect(() => {
    if (done) return
    const t = setInterval(() => setSeconds((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [done])

  // record the result once per puzzle (writing to localStorage is the external side effect)
  useEffect(() => {
    if (done && recordedFor.current !== cw) {
      recordedFor.current = cw
      if (saved) return // reopened an already-solved daily: nothing new to record
      recordResult(game, { won: revealed.size === 0, time: { variant: 'standard', seconds } })
      if (daily) saveDailyResult(slot, today, { seconds, mistakes: 0, helps: revealed.size, grid: shareGrid(cw, revealed), ...(date && { late: true }) })
      launchConfetti()
    }
  }, [done, cw, revealed, seconds, saved, daily, date, slot, today, game, shareGrid])

  // save progress on every letter and every second of the timer; drop it once solved
  useEffect(() => {
    if (!daily || saved) return
    if (done) clearProgress(progressSlot)
    else saveProgress<Progress>(progressSlot, today, fingerprint(cw), { entries, seconds, revealed: [...revealed], checked: [...checked] })
  }, [daily, saved, done, progressSlot, today, cw, entries, seconds, revealed, checked])

  const dailyResult: DailyResult | undefined =
    daily && done ? saved ?? { seconds, mistakes: 0, helps: revealed.size, grid: shareGrid(cw, revealed), ...(date && { late: true }) } : undefined
  // pops up when the last letter goes in, not when reopening a daily solved earlier
  const showSolved = done && !saved && dismissedFor !== cw

  const newPuzzle = () => {
    let next: CW
    if (mini) {
      const i = randomMiniIndex(lang, today, miniIndex)
      setMiniIndex(i)
      next = miniPuzzle(lang, i)
    } else next = generateCrossword(bank)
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

  /**
   * Types a letter at the cursor. When that finishes the current word — correctly, if checking as you
   * type is on; merely filled, if it's off (so the jump gives nothing away) — the cursor jumps to the
   * next word that still needs work. Otherwise it moves one square along the word.
   */
  const typeLetter = (letter: string) => {
    if (done) return
    const word = wordAt(cw, cursor, dir)
    const next = entries.map((row) => row.slice())
    next[cursor.r][cursor.c] = letter
    setLetter(cursor, letter)
    const finished = (w: PlacedWord) =>
      cellsOf(w).every(({ r, c }) => (showMistakes ? next[r][c] === cw.grid[r][c] : next[r][c] !== ''))
    if (word && finished(word)) {
      const ordered = inClueOrder(cw.words)
      const i = ordered.indexOf(word)
      for (let k = 1; k < ordered.length; k++) {
        const w = ordered[(i + k) % ordered.length]
        if (!finished(w)) {
          setDir(w.dir)
          setCursor(cellsOf(w).find(({ r, c }) => !next[r][c]) ?? cellsOf(w).find(({ r, c }) => next[r][c] !== cw.grid[r][c]) ?? { r: w.row, c: w.col })
          return
        }
      }
      return // every word is finished: stay put
    }
    step(1)
  }

  const step = (delta: number) => {
    const dr = dir === 'down' ? delta : 0
    const dc = dir === 'across' ? delta : 0
    if (isLetter(cursor.r + dr, cursor.c + dc)) setCursor({ r: cursor.r + dr, c: cursor.c + dc })
  }

  /** Backspace: clear this square, or if it's already empty, step back and clear the previous one. */
  const erase = () => {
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
  }

  /** Moves to the previous/next clue in clue order (Tab / Shift+Tab, or the arrows on the clue bar). */
  const moveClue = (delta: number) => {
    const ordered = inClueOrder(cw.words)
    const i = active ? ordered.indexOf(active) : -1
    selectWord(ordered[(i + delta + ordered.length) % ordered.length])
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const k = e.key
    const letter = k.length === 1 ? toLetter(k) : null
    if (letter) {
      e.preventDefault()
      typeLetter(letter)
    } else if (k === 'Backspace') {
      e.preventDefault()
      erase()
    } else if (k === 'Delete') {
      setLetter(cursor, '')
    } else if (k === ' ') {
      e.preventDefault()
      select(cursor)
    } else if (k === 'Tab' || k === 'Enter') {
      e.preventDefault()
      moveClue(e.shiftKey ? -1 : 1)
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

  /** Runs a toolbar action, then hands keyboard focus back to the grid so typing keeps working. */
  const act = (fn: () => void) => () => {
    fn()
    inputRef.current?.focus({ preventScroll: true })
  }

  // Show the grid as one solid square: pad the shorter side with black squares, centring the puzzle.
  // (Padding is display-only, so the puzzle itself — and saved progress — are unchanged.)
  const size = Math.max(cw.rows, cw.cols)
  const padR = Math.floor((size - cw.rows) / 2)
  const padC = Math.floor((size - cw.cols) / 2)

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

  // On phones the actions sit under the on-screen keyboard, so the grid stays near the top of the screen.
  const actions = (
    <div className="actions">
      <button onClick={act(() => check(active ? cellsOf(active) : []))}>{t('cw.checkWord')}</button>
      <button onClick={act(() => check(allCells))}>{t('cw.checkAll')}</button>
      <button onClick={act(() => reveal([cursor]))}>{t('cw.revealLetter')}</button>
      <button onClick={act(() => reveal(active ? cellsOf(active) : []))}>{t('cw.revealWord')}</button>
      {!daily && <button onClick={act(() => reveal(allCells))}>{t('cw.revealAll')}</button>}
      {!daily && <button onClick={act(newPuzzle)}>{t('newPuzzle')}</button>}
      <label className="toggle">
        <input type="checkbox" checked={showMistakes} onChange={(e) => act(() => setShowMistakes(e.target.checked))()} />{' '}
        {t('cw.checkAsYouType')}
      </label>
    </div>
  )

  return (
    <div className={`game crossword ${mini ? 'mini' : 'classic'}`}>
      {daily && <DailyBanner game={game} slot={slot} dateKey={today} result={dailyResult} archive={Boolean(date)} />}
      <div className="toolbar">
        <div className="meta">
          <span>⏱ {formatTime(seconds)}</span>
        </div>
        {!touch && actions}
      </div>

      {active && (
        <div className="clue-bar">
          <button className="clue-nav" aria-label={t('cw.prevClue')} onClick={() => moveClue(-1)}>
            ‹
          </button>
          <div className="current-clue" onClick={() => select(cursor)}>
            <b>
              {active.number} {t(active.dir === 'across' ? 'cw.across' : 'cw.down')}
            </b>{' '}
            {active.clue}
          </div>
          <button className="clue-nav" aria-label={t('cw.nextClue')} onClick={() => moveClue(1)}>
            ›
          </button>
        </div>
      )}

      <div className="crossword-layout">
        <div className="board-wrap">
        <div
          className="crossword-board"
          style={{ gridTemplateColumns: `repeat(${size}, var(--cw-cell))` }}
          aria-hidden
        >
          {Array.from({ length: size }, (_, gr) =>
            Array.from({ length: size }, (_, gc) => {
              const r = gr - padR
              const c = gc - padC
              const v = isLetter(r, c) ? cw.grid[r][c] : null
              if (v === null) return <div key={`b${gr},${gc}`} className="cw-cell block" />
              const k = `${r},${c}`
              const entry = entries[r][c]
              const cls = [
                'cw-cell',
                cursor.r === r && cursor.c === c ? 'cursor' : '',
                activeCells.has(k) ? 'in-word' : '',
                checked.has(k) || (showMistakes && entry && entry !== v) ? 'wrong' : '',
                showMistakes && entry === v ? 'correct' : '',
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
          aria-label={active ? `${active.number} ${t(active.dir === 'across' ? 'cw.across' : 'cw.down')}: ${active.clue}` : t('cw.input')}
          inputMode={touch ? 'none' : undefined}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value=""
          onKeyDown={onKeyDown}
          onChange={(e) => {
            const letter = toLetter(e.target.value.slice(-1))
            if (letter) typeLetter(letter)
          }}
        />
        {touch && !done && (
          <div className="cw-keyboard">
            {KEY_ROWS.map((row, i) => (
              <div key={row} className="kb-row">
                {[...row].map((ch) => (
                  <button key={ch} onClick={act(() => typeLetter(ch))}>
                    {ch}
                  </button>
                ))}
                {i === KEY_ROWS.length - 1 && (
                  <button className="kb-wide" aria-label={t('cw.backspace')} onClick={act(erase)}>
                    ⌫
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {touch && actions}
      </div>
        <div className="clues">
          <div>
            <h3>{t('cw.across')}</h3>
            <ol>{clueList('across')}</ol>
          </div>
          <div>
            <h3>{t('cw.down')}</h3>
            <ol>{clueList('down')}</ol>
          </div>
        </div>
      </div>

      {done && !daily && (
        <div className="banner success">
          {revealed.size ? t('cw.helped') : t('cw.solved', { time: formatTime(seconds) })}{' '}
          <button onClick={newPuzzle}>{t('newPuzzle')}</button>
        </div>
      )}
      {showSolved && (
        <SolvedCard
          daily={dailyResult && { game, slot, dateKey: today, result: dailyResult, archive: Boolean(date) }}
          seconds={seconds}
          detail={revealed.size ? t('daily.revealed', { n: revealed.size }) : undefined}
          onNewPuzzle={daily ? undefined : newPuzzle}
          onClose={() => setDismissedFor(cw)}
        />
      )}
    </div>
  )
}
