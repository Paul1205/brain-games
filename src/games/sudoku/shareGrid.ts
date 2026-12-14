/** Per-box flags kept while playing, for the share picture. */
export const HINTED = 1
export const MISTAKE = 2

/** The 3×3 boxes of the board: 🟩 solved alone, 🟨 used a hint there, 🟥 made a mistake there. */
export function sudokuShareGrid(boxMarks: readonly number[]): string {
  const square = (m: number) => (m & MISTAKE ? '🟥' : m & HINTED ? '🟨' : '🟩')
  return [0, 3, 6].map((b) => [b, b + 1, b + 2].map((i) => square(boxMarks[i] ?? 0)).join('')).join('\n')
}
