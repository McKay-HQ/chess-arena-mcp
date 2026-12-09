import type { GameState } from "./types";

/**
 * Whether a polled state moves the shown game forward. Late or overlapping responses can
 * carry an older position, so only accept a state for the same game that has more moves
 * or newly ended.
 */
export function isNewerState(latest: GameState, current: GameState | null): boolean {
  if (!current || latest.game_id !== current.game_id) return false;
  return latest.history.length > current.history.length || (latest.is_over && !current.is_over);
}
