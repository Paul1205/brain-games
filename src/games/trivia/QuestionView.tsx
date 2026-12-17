import { useI18n } from '../../lib/context'
import { SECONDS, type Round } from './round'

/** The question on screen: progress, timer bar, answers, and feedback once answered. */
export default function QuestionView({ round, onPick, onNext }: { round: Round; onPick: (i: number) => void; onNext: () => void }) {
  const { lang, t } = useI18n()
  const q = round.questions[round.index]
  const answered = round.picked !== null
  const [text, answers, note] = q[lang]
  const correctText = answers[0]
  return (
    <>
      <div className="toolbar">
        <div className="meta">
          <span>{t('trivia.question', { i: round.index + 1, n: round.questions.length })}</span>
          <span>{t(`cat.${q.c}`)}</span>
          <span>{t('score', { n: round.score })}</span>
          {round.streak >= 3 && <span className="streak">{t('trivia.streak', { n: round.streak })}</span>}
        </div>
      </div>
      <div className="timer-bar">
        <div style={{ width: `${(round.timeLeft / SECONDS) * 100}%` }} />
      </div>
      <h2 className="question">{text}</h2>
      <div className="options">
        {q.order.map((i) => {
          const cls = answered ? (i === 0 ? 'correct' : i === round.picked ? 'incorrect' : 'dim') : ''
          return (
            <button key={i} className={`option ${cls}`} onClick={() => onPick(i)} disabled={answered}>
              {answers[i]}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className="feedback">
          <p>
            {round.picked === 0
              ? t('trivia.correct')
              : round.picked === -1
                ? t('trivia.timeUp', { a: correctText })
                : t('trivia.wrong', { a: correctText })}
            {note ? ` ${note}` : ''}
          </p>
          <button onClick={onNext} autoFocus>
            {round.index + 1 >= round.questions.length ? t('seeResults') : t('trivia.next')}
          </button>
        </div>
      )}
    </>
  )
}
