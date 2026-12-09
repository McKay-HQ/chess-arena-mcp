import { describe, expect, it } from "vitest";
import { parsePlacement, squareName } from "./fen";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("parsePlacement", () => {
  it("maps the starting position with rank 8 first and the a-file first", () => {
    const grid = parsePlacement(START);
    expect(grid).toHaveLength(8);
    expect(grid.every((rank) => rank.length === 8)).toBe(true);
    expect(grid[0].join("")).toBe("rnbqkbnr");
    expect(grid[7][4]).toBe("K");
    expect(grid[4].every((square) => square === null)).toBe(true);
  });

  it("expands digit runs between pieces", () => {
    const grid = parsePlacement("8/8/8/8/4P3/8/8/k6K b - - 0 1");
    expect(grid[4][4]).toBe("P");
    expect(grid[4].filter(Boolean)).toEqual(["P"]);
    expect(grid[7][0]).toBe("k");
    expect(grid[7][7]).toBe("K");
  });
});

describe("squareName", () => {
  it("names squares from grid coordinates", () => {
    expect(squareName(0, 0)).toBe("a8");
    expect(squareName(7, 4)).toBe("e1");
    expect(squareName(4, 4)).toBe("e4");
  });
});
