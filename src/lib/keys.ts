/**
 * The answer a number key picks (1–4 in Trivia, 1–2 in Fact or Fiction), as a 0-based position,
 * or undefined when the key is meant for something else (a shortcut, or typing in a field).
 */
export function answerKey(e: KeyboardEvent, count: number): number | undefined {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return undefined
  const target = e.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return undefined
  const k = Number(e.key)
  return Number.isInteger(k) && k >= 1 && k <= count ? k - 1 : undefined
}
