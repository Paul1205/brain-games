import { Component, type ErrorInfo, type ReactNode } from 'react'

const PREFIX = 'brain-games:'

/** Removes only this app's saved data; other sites on the same origin (GitHub Pages) keep theirs. */
function resetSavedData() {
  try {
    const mine = Object.keys(localStorage).filter((k) => k.startsWith(PREFIX))
    mine.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* storage unavailable */
  }
}

/**
 * Last line of defence: if rendering ever throws, show a way out instead of a blank page.
 * It sits outside the language provider (which could be what failed), so it speaks both languages.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Brain Games crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="app crash" role="alert">
        <h1>Something went wrong · Ceva n-a mers bine</h1>
        <p>Try reloading the page. If that doesn’t help, reset this game’s saved data (scores, streaks and progress).</p>
        <p lang="ro">Reîncarcă pagina. Dacă nu ajută, șterge datele salvate ale jocului (scoruri, serii și progres).</p>
        <div className="crash-actions">
          <button className="primary" onClick={() => location.reload()}>
            Reload · Reîncarcă
          </button>
          <button
            onClick={() => {
              resetSavedData()
              location.reload()
            }}
          >
            Reset saved data · Șterge datele
          </button>
        </div>
      </div>
    )
  }
}
