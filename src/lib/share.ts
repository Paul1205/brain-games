import type { Translate } from './context'
import { type DailyGame, type DailyResult } from './daily'
import { formatTime } from './stats'

/** The text people paste into a chat: title, emoji grid, time, streak and a link back to today's puzzle. */
export function dailyShareText(t: Translate, game: DailyGame, n: number, result: DailyResult, streak: number): string {
  const title = t('daily.title', { game: t(`daily.${game}`), n })
  const detail =
    game === 'sudoku'
      ? `${t('sudoku.mistakes', { n: result.mistakes })} · ${t('daily.hints', { n: result.helps })}`
      : game === 'trivia'
        ? triviaScore(t, result)
        : game === 'scramble'
          ? scrambleScore(t, result)
          : t('daily.revealed', { n: result.helps })
  const url = `${location.origin}${location.pathname}#/daily/${game}`
  return [`${title} ✅`, result.grid ?? '', `⏱ ${formatTime(result.seconds)} · ${detail}`, streak > 1 ? t('daily.streak', { n: streak }) : '', url]
    .filter(Boolean)
    .join('\n')
}

/** "4 of 5 correct", from the result's one square per question. */
export function triviaScore(t: Translate, result: DailyResult): string {
  const total = [...(result.grid ?? '')].length
  return t('trivia.correctOf', { c: total - result.mistakes, t: total })
}

/** "4 of 5 words solved", from the result's one square per word. */
export function scrambleScore(t: Translate, result: DailyResult): string {
  const total = [...(result.grid ?? '')].length
  return t('scr.dailyScore', { c: total - result.mistakes, t: total })
}

/** Phones get the native share sheet; desktops copy to the clipboard. Resolves to what happened. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text })
      return 'shared'
    }
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'failed' // share sheet cancelled or clipboard blocked
  }
}
