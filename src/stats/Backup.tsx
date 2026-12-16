import { useRef, useState } from 'react'
import { BackupError, downloadBackup, restoreBackup } from '../lib/backup'
import { useI18n } from '../lib/context'

/** Download all saved progress as a file, or merge one back in (e.g. on a new phone). */
export default function Backup({ onRestored }: { onRestored: () => void }) {
  const { t } = useI18n()
  const input = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const restore = async (file: File | undefined) => {
    if (!file) return
    try {
      const { dailies, games } = restoreBackup(await file.text())
      setMessage({ ok: true, text: t('backup.restored', { d: dailies, g: games }) })
      onRestored()
    } catch (e) {
      setMessage({ ok: false, text: t(`backup.${e instanceof BackupError ? e.reason : 'notBackup'}`) })
    } finally {
      if (input.current) input.current.value = '' // choosing the same file again still restores
    }
  }

  return (
    <section className="stats-backup" aria-labelledby="backup-title">
      <h2 id="backup-title">{t('backup.title')}</h2>
      <p className="muted">{t('backup.text')}</p>
      <div className="actions">
        <button onClick={() => downloadBackup()}>{t('backup.download')}</button>
        <button onClick={() => input.current?.click()}>{t('backup.restore')}</button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label={t('backup.restore')}
          onChange={(e) => void restore(e.target.files?.[0])}
        />
      </div>
      {message && (
        <p role="status" className={`banner ${message.ok ? 'success' : 'error'}`}>
          {message.text}
        </p>
      )}
    </section>
  )
}
