// `./questions?lang=en` / `?lang=ro`: the bank in one language (see vite-plugin-split-lang.ts).
declare module '*questions?lang=en' {
  export const QUESTIONS: import('./bank').BankQuestion[]
}
declare module '*questions?lang=ro' {
  export const QUESTIONS: import('./bank').BankQuestion[]
}
