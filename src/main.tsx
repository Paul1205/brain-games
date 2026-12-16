import { options } from 'preact'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { GAMES, routePage, StatsPage } from './games'
import ErrorBoundary from './lib/ErrorBoundary'
import { I18nProvider } from './lib/i18n'
import './index.css'

// Preact runs effects up to a frame after a render; React runs them before the next click or key
// press. The games rely on that: effects save progress (a letter typed just before closing the tab
// must not be lost) and keep keyboard handlers current. Running them right after each render, in
// a microtask, gives React's guarantee.
options.requestAnimationFrame = queueMicrotask

const root = createRoot(document.getElementById('root')!)
const render = () =>
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <I18nProvider>
          <App />
        </I18nProvider>
      </ErrorBoundary>
    </StrictMode>,
  )

// A link straight to a game (e.g. a shared daily) or the stats page renders once that game has arrived; its files were
// requested together with this script (see vite-plugin-route-preload.ts). Rendering earlier would show
// "Loading…" and React would then hold the game back for a further ~300 ms. Don't wait more than 1 s.
const linked = routePage()
if (linked) {
  const timeout = new Promise((done) => setTimeout(done, 1000))
  Promise.race([linked.preload(), timeout]).then(render, render)
} else render()

// Then, once the browser is idle, fetch the other games too, so opening one later is instant.
const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1500))
window.addEventListener('load', () =>
  idle(() => [...GAMES.map((g) => g.component), StatsPage].forEach((page) => void page.prefetch())),
)

// keep a copy of the app on the device so it opens and plays offline (built site only: in dev it would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // unsupported or blocked (e.g. private mode): the site still works online
    })
  })
}
