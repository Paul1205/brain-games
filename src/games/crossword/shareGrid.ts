import type { Crossword, PlacedWord } from './engine'

/** Spoiler-free picture of a solved puzzle for sharing: 🟩 solved alone, 🟨 needed a reveal, ⬛ black square. */
export function miniShareGrid(cw: Crossword, revealed: ReadonlySet<string>): string {
  return cw.grid
    .map((row, r) => row.map((v, c) => (v === null ? '⬛' : revealed.has(`${r},${c}`) ? '🟨' : '🟩')).join(''))
    .join('\n')
}

/** Classic grids are too big and sparse to draw, so one square per word: across on one line, down on the next. */
export function classicShareGrid(cw: Crossword, revealed: ReadonlySet<string>): string {
  const square = (w: PlacedWord) => {
    for (let i = 0; i < w.answer.length; i++) {
      const r = w.dir === 'across' ? w.row : w.row + i
      const c = w.dir === 'across' ? w.col + i : w.col
      if (revealed.has(`${r},${c}`)) return '🟨'
    }
    return '🟩'
  }
  const line = (dir: PlacedWord['dir'], arrow: string) =>
    `${arrow} ${cw.words
      .filter((w) => w.dir === dir)
      .sort((a, b) => a.number - b.number)
      .map(square)
      .join('')}`
  return [line('across', '➡️'), line('down', '⬇️')].join('\n')
}
