import { describe, expect, it } from "vitest";
import { movesBetween, movesFrom, numberedMoves } from "./moves";

const LEGAL = ["b7a8b", "b7a8n", "b7a8q", "b7a8r", "b7b8q", "e2e3", "e2e4", "g1f3"];

describe("movesFrom", () => {
  it("returns only moves starting on the square", () => {
    expect(movesFrom(LEGAL, "e2")).toEqual(["e2e3", "e2e4"]);
    expect(movesFrom(LEGAL, "a1")).toEqual([]);
  });
});

describe("movesBetween", () => {
  it("returns one move for a normal move and four for a promotion", () => {
    expect(movesBetween(LEGAL, "e2", "e4")).toEqual(["e2e4"]);
    expect(movesBetween(LEGAL, "b7", "a8")).toHaveLength(4);
    expect(movesBetween(LEGAL, "e2", "e5")).toEqual([]);
  });
});

describe("numberedMoves", () => {
  it("pairs moves and leaves Black empty after White's last move", () => {
    const afterNf3 = "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2";
    expect(numberedMoves(["e4", "e5", "Nf3"], afterNf3)).toEqual([
      { number: 1, white: "e4", black: "e5" },
      { number: 2, white: "Nf3" },
    ]);
    expect(numberedMoves([], "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toEqual([]);
  });

  it("numbers a game started from a position with Black to move", () => {
    // Started at move 10 with Black to move, then 10... Nf6 11. d4.
    const fen = "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 11";
    expect(numberedMoves(["Nf6", "d4"], fen)).toEqual([
      { number: 10, white: "…", black: "Nf6" },
      { number: 11, white: "d4" },
    ]);
  });
});
