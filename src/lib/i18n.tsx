import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { I18nContext, useI18n, type Translate } from './context'
import { LANGS, STRINGS, type Lang } from './strings'

const KEY = 'brain-games:lang'

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'en' || saved === 'ro') return saved
  } catch {
    /* ignore */
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ro') ? 'ro' : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(KEY, l)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback<Translate>(
    (key, vars) => {
      let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v))
      return s
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}


export function LanguageSelector() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className="segmented lang-select" role="group" aria-label={t('language')}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          className={l.id === lang ? 'active' : ''}
          aria-pressed={l.id === lang}
          title={l.label}
          lang={l.id}
          onClick={() => setLang(l.id)}
        >
          {l.short}
        </button>
      ))}
    </div>
  )
}
