/** Legal UCI moves that start on a square. */
export function movesFrom(legalMoves: string[], from: string): string[] {
  return legalMoves.filter((move) => move.startsWith(from));
}

/** Legal UCI moves from one square to another. More than one means a promotion choice. */
export function movesBetween(legalMoves: string[], from: string, to: string): string[] {
  return movesFrom(legalMoves, from).filter((move) => move.slice(2, 4) === to);
}

export interface MovePair {
  number: number;
  white: string;
  black?: string;
}

/** Group a SAN history into numbered White and Black pairs. */
export function numberedMoves(history: string[]): MovePair[] {
  const pairs: MovePair[] = [];
  for (let i = 0; i < history.length; i += 2) {
    pairs.push({ number: i / 2 + 1, white: history[i], black: history[i + 1] });
  }
  return pairs;
}
