import type { Side } from "./types";

const VALUES = { q: 9, r: 5, b: 3, n: 3, p: 1 } as const;

export type PieceType = keyof typeof VALUES;

export interface Material {
  /** Piece types this side has more of than the opponent, one entry per extra piece. */
  extra: PieceType[];
  /** Point lead over the opponent, or 0 when not ahead. */
  lead: number;
}

/** Compare the pieces on the board, so promotions count correctly. */
export function materialFor(fen: string, side: Side): Material {
  const placement = fen.split(" ")[0];
  const count = (char: string) => [...placement].filter((square) => square === char).length;
  const sign = side === "white" ? 1 : -1;
  const extra: PieceType[] = [];
  let lead = 0;
  for (const type of Object.keys(VALUES) as PieceType[]) {
    const diff = (count(type.toUpperCase()) - count(type)) * sign;
    lead += diff * VALUES[type];
    for (let i = 0; i < diff; i++) extra.push(type);
  }
  return { extra, lead: Math.max(lead, 0) };
}
