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

/**
 * English: 1 → one, else other.
 * Romanian: 1 → one ("1 zi"); 0 and numbers ending in 01–19 → other ("5 zile", "101 zile");
 * everything else takes "de" → many ("20 de zile", "100 de zile").
 */
function pluralForm(lang: Lang, n: number): 'one' | 'other' | 'many' {
  if (n === 1) return 'one'
  if (lang !== 'ro') return 'other'
  const r = Math.abs(n) % 100
  return n === 0 || (r >= 1 && r <= 19) ? 'other' : 'many'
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
      const table: Record<string, string> = STRINGS[lang]
      // Count-dependent wording: `key.one` / `key.many` variants are picked from vars.n when present.
      const form = typeof vars?.n === 'number' ? pluralForm(lang, vars.n) : 'other'
      let s = (form !== 'other' && table[`${key}.${form}`]) || STRINGS[lang][key] || STRINGS.en[key] || key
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
