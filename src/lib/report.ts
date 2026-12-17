/**
 * "Report a problem" links: a GitHub issue already filled in with what the player was looking at,
 * so a wrong answer or a clumsy translation can be fixed without anyone having to describe it.
 */
const ISSUES = 'https://github.com/Paul1205/brain-games/issues/new'

export function reportUrl(title: string, details: string[]): string {
  const body = [...details, '', '**What’s wrong?**', '']
  return `${ISSUES}?${new URLSearchParams({ title, body: body.join('\n') })}`
}
