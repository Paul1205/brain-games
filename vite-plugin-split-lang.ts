import type { Plugin } from 'vite'
import { contentId } from './src/lib/hash.ts'

/**
 * `import('./questions?lang=en')` gets the module with only one language in it.
 *
 * Content files keep both languages side by side (`{ c, en: [...], ro: [...] }`), which is what
 * makes them easy to edit and lets the tests compare the translations. A player only ever needs
 * one language, so for an import with `?lang=xx` this drops the other language's property from
 * every object literal that has both, and adds the `id` the content would otherwise compute from
 * its English text (`contentId` of the first English string), so ids match in both downloads.
 * It works on the parsed syntax tree, not on text, so formatting and quoting don't matter.
 */

type Node = { type: string; start: number; end: number; [key: string]: unknown }
type Property = Node & { key: Node & { name?: string }; value: Node; shorthand?: boolean; computed?: boolean }

const LANGS = ['en', 'ro'] as const

export function keepOneLanguage(code: string, lang: string, parse: (code: string) => unknown): string {
  const cuts: { start: number; end: number; insert: string }[] = []
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) return node.forEach(visit)
    const n = node as Node
    if (n.type === 'ObjectExpression') {
      const props = (n.properties as Node[]).filter(
        (p): p is Property => p.type === 'Property' && !(p as Property).shorthand && !(p as Property).computed,
      )
      const byLang = Object.fromEntries(props.filter((p) => LANGS.includes(p.key.name as never)).map((p) => [p.key.name!, p]))
      if (byLang.en && byLang.ro) {
        const first = (byLang.en.value as Node & { elements?: Node[] }).elements?.[0] as (Node & { value?: unknown }) | undefined
        if (typeof first?.value !== 'string') throw new Error(`split-lang: expected English text first, at ${byLang.en.start}`)
        const all = n.properties as Node[]
        for (const other of LANGS.filter((l) => l !== lang)) {
          const p = byLang[other]
          const i = all.indexOf(p)
          // take the comma with it: up to the next property, or from the previous one if it's last
          const range = i < all.length - 1 ? { start: p.start, end: all[i + 1].start } : { start: all[i - 1].end, end: p.end }
          cuts.push({ ...range, insert: '' })
        }
        cuts.push({ start: n.start + 1, end: n.start + 1, insert: ` id: ${JSON.stringify(contentId(first.value))},` })
        return // content objects don't nest
      }
    }
    for (const [key, value] of Object.entries(n)) if (key !== 'type') visit(value)
  }
  visit(parse(code))
  let out = code
  for (const c of cuts.sort((a, b) => b.start - a.start)) out = out.slice(0, c.start) + c.insert + out.slice(c.end)
  return out
}

export function splitLanguages(): Plugin {
  return {
    name: 'split-languages',
    enforce: 'post', // after TypeScript is stripped, so the code parses as JavaScript
    transform(code, id) {
      const lang = /\?(?:.*&)?lang=(en|ro)(?:&|$)/.exec(id)?.[1]
      if (!lang) return null
      return { code: keepOneLanguage(code, lang, (c) => this.parse(c)), map: null }
    },
  }
}
