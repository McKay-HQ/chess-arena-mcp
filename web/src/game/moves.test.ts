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
    expect(numberedMoves(["e4", "e5", "Nf3"])).toEqual([
      { number: 1, white: "e4", black: "e5" },
      { number: 2, white: "Nf3", black: undefined },
    ]);
    expect(numberedMoves([])).toEqual([]);
  });
});
