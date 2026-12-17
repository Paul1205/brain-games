import { useEffect, useState } from 'react'
import { questionId } from '../../lib/rotation'
import type { Lang } from '../../lib/strings'
import type { CategoryId } from './categories'
import type { Localized, Question } from './questions'

/**
 * The question bank as the game downloads it: one language at a time (about half the size), each
 * question with its id. `questions.ts` keeps both languages side by side for editing and tests;
 * vite-plugin-split-lang.ts strips the other language from `./questions?lang=xx` at build time.
 */

export type BankQuestion = { id: string; c: CategoryId } & Partial<Record<Lang, Localized>>

export interface Bank {
  lang: Lang
  questions: BankQuestion[]
  byId: Map<string, BankQuestion>
}

export function makeBank(lang: Lang, questions: readonly (BankQuestion | Question)[]): Bank {
  const list = questions.map((q) => ({ ...q, id: questionId(q) }))
  return { lang, questions: list, byId: new Map(list.map((q) => [q.id, q])) }
}

const LOADERS: Record<Lang, () => Promise<{ QUESTIONS: BankQuestion[] }>> = {
  en: () => import('./questions?lang=en'),
  ro: () => import('./questions?lang=ro'),
}

const loading = new Map<Lang, Promise<Bank>>()

export function loadBank(lang: Lang): Promise<Bank> {
  let bank = loading.get(lang)
  if (!bank) {
    bank = LOADERS[lang]().then((m) => makeBank(lang, m.QUESTIONS))
    loading.set(lang, bank)
  }
  return bank
}

/** The bank for `lang`, or undefined while it downloads (switching language fetches the other one). */
export function useBank(lang: Lang): Bank | undefined {
  const [bank, setBank] = useState<Bank>()
  useEffect(() => {
    let live = true
    void loadBank(lang).then((b) => live && setBank(b))
    return () => {
      live = false
    }
  }, [lang])
  return bank?.lang === lang ? bank : undefined
}

/** A question's text in `lang`: from that language's bank, so a round keeps going after a switch. */
export const textOf = (bank: Bank, id: string): Localized => bank.byId.get(id)![bank.lang]!
