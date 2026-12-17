import { useCallback, useEffect, useMemo, useState } from 'react'
import DailyBanner from '../../lib/DailyBanner'
import SolvedCard from '../../lib/SolvedCard'
import { launchConfetti } from '../../lib/confetti'
import { useI18n } from '../../lib/context'
import { focusOnMount } from '../../lib/focus'
import { clearProgress, dateKey, getDailyResult, loadProgress, saveDailyResult, saveProgress, type DailyResult } from '../../lib/daily'
import { textOf, useBank, type Bank } from './bank'
import { dailyTriviaQuestions, DAILY_QUESTIONS, triviaShareGrid } from './daily'
import QuestionView from './QuestionView'
import { answer, newRound, nextQuestion, SECONDS, useCategoryTally, useQuestionTimer, type Round, type RoundQuestion } from './round'

/** One series for both languages: the questions are the same, only their wording differs. */
const SLOT = 'trivia'

/** Saved after every answer, so a reload continues with the next question and no answer can be taken back. */
interface Progress {
  picks: number[]
  score: number
  streak: number
  seconds: number
}

function validProgress(p: Progress | undefined): p is Progress {
  return (
    p !== undefined &&
    Array.isArray(p.picks) &&
    p.picks.length < DAILY_QUESTIONS &&
    p.picks.every((i) => Number.isInteger(i) && i >= -1 && i <= 3) &&
    [p.score, p.streak, p.seconds].every((n) => Number.isInteger(n) && n >= 0)
  )
}

function dailyResult(round: Round, archive: boolean): DailyResult {
  const wrong = round.picks.filter((i) => i !== 0).length
  // wrong answers count as help taken, so a perfect day shows as "unaided" on the stats calendar
  return { seconds: round.seconds, mistakes: wrong, helps: wrong, grid: triviaShareGrid(round.picks), ...(archive && { late: true }) }
}

function resume(questions: RoundQuestion[], p: Progress): Round {
  const correct = p.picks.filter((i) => i === 0).length
  return { ...newRound(questions), index: p.picks.length, picks: p.picks, correct, score: p.score, streak: p.streak, seconds: p.seconds }
}

export default function DailyTrivia({ date }: { date?: string }) {
  const { lang, t } = useI18n()
  const bank = useBank(lang)
  return bank ? <Daily date={date} bank={bank} /> : <p className="muted loading">{t('loading')}</p>
}

function Daily({ date, bank }: { date?: string; bank: Bank }) {
  const { t } = useI18n()
  const today = date ?? dateKey()
  const archive = Boolean(date)
  // an archive day keeps its own in-progress save, so it never replaces today's
  const progressSlot = archive ? `${SLOT}:archive` : SLOT
  // the same ids and answer order in either language, so switching language keeps the round
  const questions = useMemo(() => dailyTriviaQuestions(today, bank), [today, bank])
  const fingerprint = questions.map((q) => q.id).join(',')

  const [result, setResult] = useState<DailyResult | undefined>(() => getDailyResult(SLOT, today))
  const [saved] = useState(() => {
    if (result) return undefined
    const p = loadProgress<Progress>(progressSlot, today, fingerprint)
    return validProgress(p) ? p : undefined
  })
  const [round, setRound] = useState<Round | null>(null)
  const [showCard, setShowCard] = useState(false)

  useQuestionTimer(round, setRound, Boolean(result))
  useCategoryTally(round)
  const pick = useCallback((i: number) => setRound((r) => r && answer(r, i)), [])

  // keep each answer the moment it's given (the timer running out counts as one); the last one
  // records the day's result straight away, before the results are even opened
  const answeredCount = round?.picks.length ?? 0
  useEffect(() => {
    if (!round || result || answeredCount === 0) return
    if (answeredCount < DAILY_QUESTIONS) {
      saveProgress<Progress>(progressSlot, today, fingerprint, { picks: round.picks, score: round.score, streak: round.streak, seconds: round.seconds })
    } else {
      saveDailyResult(SLOT, today, dailyResult(round, archive))
      clearProgress(progressSlot)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a new answer comes in
  }, [answeredCount])

  const start = () => setRound(saved ? resume(questions, saved) : newRound(questions))

  const next = () => {
    if (!round) return
    if (round.index + 1 < round.questions.length) return setRound(nextQuestion(round))
    const r = dailyResult(round, archive)
    setResult(r)
    setShowCard(true)
    if (r.mistakes === 0) launchConfetti()
  }

  const banner = <DailyBanner game="trivia" slot={SLOT} dateKey={today} result={result} archive={archive} />

  if (result) {
    const marks = [...(result.grid ?? '')]
    const correct = DAILY_QUESTIONS - result.mistakes
    return (
      <div className="game trivia">
        {banner}
        <h2 className="trivia-review-title">{t('trivia.correctOf', { c: correct, t: DAILY_QUESTIONS })}</h2>
        <ol className="trivia-review">
          {questions.map((q, k) => {
            const right = marks[k] === '🟩'
            return (
              <li key={q.id}>
                <span aria-hidden>{marks[k] ?? '⬜'}</span>
                <span className="visually-hidden">{t(right ? 'trivia.reviewRight' : 'trivia.reviewWrong')}</span>
                <span>
                  {textOf(bank, q.id)[0]} <b>{textOf(bank, q.id)[1][0]}</b>
                </span>
              </li>
            )
          })}
        </ol>
        {showCard && (
          <SolvedCard
            daily={{ game: 'trivia', slot: SLOT, dateKey: today, result, archive }}
            seconds={result.seconds}
            detail={t('trivia.correctOf', { c: correct, t: DAILY_QUESTIONS })}
            onClose={() => setShowCard(false)}
          />
        )}
      </div>
    )
  }

  if (!round) {
    return (
      <div className="game trivia">
        {banner}
        <p className="lead">{t('trivia.dailyIntro', { n: DAILY_QUESTIONS, s: SECONDS })}</p>
        <button className="primary" onClick={start} ref={focusOnMount}>
          {saved ? t('trivia.resume', { i: saved.picks.length + 1, n: DAILY_QUESTIONS }) : t('trivia.start')}
        </button>
      </div>
    )
  }

  return (
    <div className="game trivia">
      {banner}
      <QuestionView round={round} bank={bank} onPick={pick} onNext={next} />
    </div>
  )
}
