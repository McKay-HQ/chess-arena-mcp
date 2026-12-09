import { describe, expect, it } from "vitest";
import { isNewerState } from "./sync";
import type { GameState } from "./types";

function state(overrides: Partial<GameState>): GameState {
  return {
    game_id: "g1", fen: "", side_to_move: "white", legal_moves: [], history: [],
    is_over: false, termination: null, result: "*", ...overrides,
  };
}

describe("isNewerState", () => {
  const current = state({ history: ["e4", "e5"] });

  it("accepts a state with more moves", () => {
    expect(isNewerState(state({ history: ["e4", "e5", "Nf3"] }), current)).toBe(true);
  });

  it("accepts a game that ended without a move, such as a resignation", () => {
    expect(isNewerState(state({ history: ["e4", "e5"], is_over: true }), current)).toBe(true);
  });

  it("rejects stale, unchanged, and other-game states", () => {
    expect(isNewerState(state({ history: ["e4"] }), current)).toBe(false);
    expect(isNewerState(state({ history: ["e4", "e5"] }), current)).toBe(false);
    expect(isNewerState(state({ game_id: "g2", history: ["e4", "e5", "Nf3"] }), current)).toBe(false);
    expect(isNewerState(state({ history: ["e4"] }), null)).toBe(false);
  });
});
