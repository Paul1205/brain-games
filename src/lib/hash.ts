/** FNV-1a: a stable 32-bit hash of a string. */
export function fnv1a(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** A short, stable id for a piece of content, from its English wording. */
export const contentId = (english: string): string => fnv1a(english).toString(36)
