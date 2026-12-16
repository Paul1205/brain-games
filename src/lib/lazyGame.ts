import { createElement, lazy, useState, type ComponentType } from 'react'

const RELOADED = 'brain-games:reloaded-for-update'

/** sessionStorage, but blocked storage (some private modes) never breaks loading a game. */
const flag = {
  get: () => {
    try {
      return sessionStorage.getItem(RELOADED) !== null
    } catch {
      return true // can't remember a reload, so never start one: no reload loops
    }
  },
  set: (on: boolean) => {
    try {
      if (on) sessionStorage.setItem(RELOADED, '1')
      else sessionStorage.removeItem(RELOADED)
    } catch {
      /* ignore */
    }
  },
}

export interface LazyGame<P> {
  (props: P): ReturnType<typeof createElement>
  /** Starts downloading the game the player is opening; resolves once it can render without suspending. */
  preload: () => Promise<unknown>
  /** Downloads the game in the background, for later; never reloads the page or rejects. */
  prefetch: () => Promise<void>
}

/**
 * A game whose code downloads only when it is first needed.
 *
 * Once downloaded it renders directly. Only a game that isn't there yet goes through React.lazy,
 * which shows a loading message and (by React's design) holds the finished game back for ~300 ms
 * to avoid flicker. Preloading the game a link points to before the first render avoids that delay.
 *
 * If the download fails because a new version was deployed while this page was open (the old file
 * names are gone from the server), reload once to pick up the new version. A second failure in the
 * same tab goes to the error boundary instead of reloading forever, e.g. when offline.
 */
export function lazyGame<P extends object>(load: () => Promise<{ default: ComponentType<P> }>): LazyGame<P> {
  let loaded: ComponentType<P> | undefined
  let pending: Promise<{ default: ComponentType<P> }> | undefined
  const fetchGame = () =>
    (pending ??= load().then(
      (mod) => {
        loaded = mod.default
        return mod
      },
      (err: unknown) => {
        pending = undefined // let a later attempt try again
        throw err
      },
    ))
  // for a game the player is opening: a failed download means a new version is out, so reload once
  const start = () =>
    fetchGame().then(
      (mod) => {
        flag.set(false)
        return mod
      },
      (err: unknown) => {
        if (!flag.get()) {
          flag.set(true)
          location.reload()
          return new Promise<never>(() => {}) // keep showing the loading state until the reload
        }
        throw err
      },
    )
  const Lazy = lazy(start)
  const Game = (props: P) => {
    // chosen once per mount: switching later would remount the game and lose the player's progress
    const [Component] = useState<ComponentType<P>>(() => loaded ?? (Lazy as unknown as ComponentType<P>))
    return createElement(Component, props)
  }
  Game.preload = start
  Game.prefetch = () => fetchGame().then(
    () => {},
    () => {}, // background download: failing quietly is fine, opening the game tries again
  )
  return Game
}
