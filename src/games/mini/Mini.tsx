import Crossword from '../crossword/Crossword'

/** Mini crossword: the crossword game on a dense 5×5 or 6×6 grid from the curated pool. */
export default function Mini({ daily = false, date }: { daily?: boolean; date?: string }) {
  return <Crossword daily={daily} date={date} variant="mini" />
}
