import { useEffect, useState, type ComponentType } from 'react'
import Crossword from './games/crossword/Crossword'
import FactOrFiction from './games/facts/FactOrFiction'
import Scramble from './games/scramble/Scramble'
import Sudoku from './games/sudoku/Sudoku'
import Trivia from './games/trivia/Trivia'
import { getStats, type GameId } from './lib/stats'

interface GameDef {
  id: GameId
  title: string
  emoji: string
  blurb: string
  component: ComponentType
}

const GAMES: GameDef[] = [
  { id: 'sudoku', title: 'Sudoku', emoji: '🔢', blurb: 'Fresh puzzles every time, four difficulties, pencil marks and hints.', component: Sudoku },
  { id: 'crossword', title: 'Crossword', emoji: '✏️', blurb: 'A new criss-cross grid built from scratch for every game.', component: Crossword },
  { id: 'trivia', title: 'Trivia', emoji: '🧠', blurb: 'Ten timed questions across six categories. Speed and streaks score big.', component: Trivia },
  { id: 'facts', title: 'Fact or Fiction', emoji: '★', blurb: 'Surprising truths vs. famous myths — and you learn why after every card.', component: FactOrFiction },
  { id: 'scramble', title: 'Word Scramble', emoji: '🔤', blurb: 'Unscramble the letters. Clues and hints cost points.', component: Scramble },
]

const route = () => window.location.hash.replace(/^#\/?/, '') as GameId | ''

export default function App() {
  const [current, setCurrent] = useState(route)

  useEffect(() => {
    const onHash = () => setCurrent(route())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const game = GAMES.find((g) => g.id === current)

  useEffect(() => {
    document.title = game ? `${game.title} · Brain Games` : 'Brain Games'
  }, [game])

  if (game) {
    const Game = game.component
    return (
      <div className="app">
        <header className="topbar">
          <a href="#/" className="back">
            ← All games
          </a>
          <h1>
            <span aria-hidden>{game.emoji}</span> {game.title}
          </h1>
        </header>
        <main>
          <Game key={game.id} />
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="hero">
        <h1>Brain Games</h1>
        <p>Puzzles, trivia and word games. No account, no ads — progress is saved in your browser.</p>
      </header>
      <main className="hub">
        {GAMES.map((g) => {
          const s = getStats(g.id)
          return (
            <a key={g.id} className="game-card" href={`#/${g.id}`}>
              <span className="emoji" aria-hidden>
                {g.emoji}
              </span>
              <h2>{g.title}</h2>
              <p>{g.blurb}</p>
              {s.played > 0 && (
                <span className="card-stats">
                  {g.id === 'sudoku' || g.id === 'crossword' ? `${s.won} solved` : `${s.played} played · best ${s.bestScore ?? 0}`}
                </span>
              )}
            </a>
          )
        })}
      </main>
    </div>
  )
}
