import { useState } from 'react'
import { GUIDES } from './howto'
import { useI18n } from './context'
import type { GameId } from './stats'

const seenKey = (id: GameId) => `brain-games:howto-closed:${id}`

/** Collapsible rules panel. Open on a player's first visit to a game, then remembers if they close it. */
export default function HowToPlay({ game }: { game: GameId }) {
  const { lang, t } = useI18n()
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(seenKey(game)) !== '1'
    } catch {
      return true
    }
  })
  const guide = GUIDES[game][lang]

  return (
    <details
      className="how-to"
      open={open}
      onToggle={(e) => {
        const isOpen = (e.currentTarget as HTMLDetailsElement).open
        setOpen(isOpen)
        try {
          localStorage.setItem(seenKey(game), isOpen ? '0' : '1')
        } catch {
          /* ignore */
        }
      }}
    >
      <summary>{t('howToPlay')}</summary>
      <p className="how-to-goal">{guide.goal}</p>
      <ul>
        {guide.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </details>
  )
}

