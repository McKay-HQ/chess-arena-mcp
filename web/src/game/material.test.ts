import { describe, expect, it } from "vitest";
import { materialFor } from "./material";

describe("materialFor", () => {
  it("shows no imbalance at the start", () => {
    const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    expect(materialFor(start, "white")).toEqual({ extra: [], lead: 0 });
    expect(materialFor(start, "black")).toEqual({ extra: [], lead: 0 });
  });

  it("credits the side that captured a piece", () => {
    const blackLostKnight = "r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    expect(materialFor(blackLostKnight, "white")).toEqual({ extra: ["n"], lead: 3 });
    expect(materialFor(blackLostKnight, "black")).toEqual({ extra: [], lead: 0 });
  });

  it("counts a promotion as a queen gained and a pawn lost", () => {
    const even = "Q3k3/pppppppp/8/8/8/8/1PPPPPPP/4K3 w - - 0 1";
    expect(materialFor(even, "white")).toEqual({ extra: ["q"], lead: 8 });
    expect(materialFor(even, "black")).toEqual({ extra: ["p"], lead: 0 });
  });
});
