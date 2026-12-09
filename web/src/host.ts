import type { App } from "@modelcontextprotocol/ext-apps";
import type { GameState, ToolResponse } from "./game/types";

/** Call a chess server tool through the host and return its structured response. */
export async function callGameTool(app: App, name: string, args: Record<string, unknown>): Promise<ToolResponse> {
  const result = await app.callServerTool({ name, arguments: args });
  if (!result.structuredContent) throw new Error(`${name} returned no structured content`);
  return result.structuredContent as ToolResponse;
}

/**
 * Post a chat message so the model takes its turn. Hosts gate this differently: Claude Desktop places it
 * in the input box, and claude.ai asks the user to approve it and may fail or deliver it late.
 */
export async function handTurnToModel(app: App, state: GameState, uci: string): Promise<void> {
  const played = `I played ${state.history[state.history.length - 1]} (${uci}) on the board in game ${state.game_id}.`;
  const request = state.is_over
    ? `${played} The game is over.`
    : `${played} Your move: choose one from legal_moves and submit it with make_move. Keep your reply to one short sentence; the board shows the position.`;
  await app.sendMessage({ role: "user", content: [{ type: "text", text: request }] });
}
