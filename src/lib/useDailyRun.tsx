import { useState } from 'react'
import DailyBanner from './DailyBanner'
import SolvedCard from './SolvedCard'
import { launchConfetti } from './confetti'
import { clearProgress, dateKey, getDailyResult, loadProgress, saveDailyResult, saveProgress, type DailyGame, type DailyResult } from './daily'

interface Options<P> {
  game: DailyGame
  /** The day's series, from `dailySlot`. */
  slot: string
  /** An archive day; today when left out. */
  date?: string
  /** What the day's content is (its question ids or words): saved progress for other content is dropped. */
  fingerprint: string
  /** Checks saved progress, which may be from an older version or edited by hand. */
  valid: (p: P | undefined) => p is P
}

/**
 * The bookkeeping every one-go daily game shares (Daily Trivia, Daily Scramble): the result, if
 * the day is done; progress saved part way, to resume from; saving as the player goes; and the
 * banner and solved card. An archive day keeps its own in-progress save, so it never replaces
 * today's, and its result is marked late, so it doesn't count towards streaks.
 */
export function useDailyRun<P>({ game, slot, date, fingerprint, valid }: Options<P>) {
  const today = date ?? dateKey()
  const archive = Boolean(date)
  const progressSlot = archive ? `${slot}:archive` : slot
  const [result, setResult] = useState<DailyResult | undefined>(() => getDailyResult(slot, today))
  const [saved] = useState(() => {
    if (result) return undefined
    const p = loadProgress<P>(progressSlot, today, fingerprint)
    return valid(p) ? p : undefined
  })
  const [showCard, setShowCard] = useState(false)
  const stamp = (r: DailyResult): DailyResult => (archive ? { ...r, late: true } : r)

  return {
    today,
    archive,
    /** The day's result, once it's done (or was done before). */
    result,
    /** Progress saved earlier today, if any, to resume from. */
    saved,
    /** Keeps progress part way, so a reload continues from here. */
    save: (p: P) => saveProgress<P>(progressSlot, today, fingerprint, p),
    /** Keeps the day's result the moment the last answer is in, before the results are opened. */
    record: (r: DailyResult) => {
      saveDailyResult(slot, today, stamp(r))
      clearProgress(progressSlot)
    },
    /** Shows the results, with the solved card, and confetti for a perfect day. */
    finish: (r: DailyResult, perfect: boolean) => {
      setResult(stamp(r))
      setShowCard(true)
      if (perfect) launchConfetti()
    },
    banner: <DailyBanner game={game} slot={slot} dateKey={today} result={result} archive={archive} />,
    /** The solved card, while it's open. */
    card: (detail: string) =>
      showCard &&
      result && (
        <SolvedCard daily={{ game, slot, dateKey: today, result, archive }} seconds={result.seconds} detail={detail} onClose={() => setShowCard(false)} />
      ),
  }
}
