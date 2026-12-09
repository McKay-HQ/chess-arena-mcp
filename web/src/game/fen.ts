export const FILES = "abcdefgh";

/** Board squares from the FEN placement field: grid[0] is rank 8, grid[row][0] is the a-file. Empty squares are null. */
export type Grid = (string | null)[][];

export function parsePlacement(fen: string): Grid {
  return fen
    .split(" ")[0]
    .split("/")
    .map((rank) => [...rank.replace(/\d/g, (n) => ".".repeat(Number(n)))].map((char) => (char === "." ? null : char)));
}

export function squareName(row: number, col: number): string {
  return `${FILES[col]}${8 - row}`;
}
