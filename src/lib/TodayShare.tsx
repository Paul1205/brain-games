import { useState } from 'react'
import { useI18n } from './context'
import type { DailyGame, DailyResult } from './daily'
import { shareText, todayShareText } from './share'

interface Props {
  dateKey: string
  n: number
  daily: { game: DailyGame; emoji: string; result?: DailyResult }[]
}

/** "Share today's results": one message for every daily, shown once at least one is solved. */
export default function TodayShare({ dateKey, n, daily }: Props) {
  const { lang, t } = useI18n()
  const [copied, setCopied] = useState(false)
  if (!daily.some((d) => d.result)) return null
  const share = async () => {
    if ((await shareText(todayShareText(t, lang, dateKey, n, daily))) === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }
  return (
    <div className="daily-share">
      <button className="primary" onClick={share}>
        {copied ? t('daily.copied') : t('daily.shareToday')}
      </button>
    </div>
  )
}
