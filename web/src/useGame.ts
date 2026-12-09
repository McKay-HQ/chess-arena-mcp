import { useCallback, useEffect, useState } from "react";
import type { App } from "@modelcontextprotocol/ext-apps";
import { callGameTool, handTurnToModel } from "./host";
import { isGameState, type GameState, type Side, type ToolResponse } from "./game/types";

const POLL_MS = 2000;
const MAX_POLLS = 90;

/**
 * Track the game shown on the board. The server is the source of truth: the board only shows
 * states returned by the chess tools, and polls get_game while it is the opponent's turn.
 */
export function useGame(app: App | null) {
  const [game, setGame] = useState<GameState | null>(null);
  const [playerSide, setPlayerSide] = useState<Side>("white");
  const [notice, setNotice] = useState<string | null>(null);
  const [stalled, setStalled] = useState(false);
  const [pgn, setPgn] = useState<string | null>(null);

  const receive = useCallback((response: ToolResponse) => {
    if (isGameState(response)) {
      setGame(response);
      if (response.player_side) setPlayerSide(response.player_side);
    }
    setNotice(response.error ? (response.error.message ?? response.error.code) : null);
  }, []);

  const opponentsTurn = game !== null && !game.is_over && game.side_to_move !== playerSide;

  useEffect(() => {
    if (!app || !game || !opponentsTurn) return;
    setStalled(false);
    let polls = 0;
    const timer = setInterval(async () => {
      if (++polls > MAX_POLLS) {
        clearInterval(timer);
        setStalled(true);
        return;
      }
      try {
        const latest = await callGameTool(app, "get_game", { game_id: game.game_id });
        if (isGameState(latest) && (latest.history.length !== game.history.length || latest.is_over)) receive(latest);
      } catch (error) {
        setNotice(String(error));
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [app, game, opponentsTurn, receive]);

  useEffect(() => {
    if (!app || !game?.is_over) return;
    callGameTool(app, "get_pgn", { game_id: game.game_id })
      .then((response) => setPgn("pgn" in response ? String(response.pgn) : null))
      .catch((error) => setNotice(String(error)));
  }, [app, game?.game_id, game?.is_over]);

  const play = useCallback(
    async (uci: string) => {
      if (!app || !game) return;
      try {
        const response = await callGameTool(app, "make_move", { game_id: game.game_id, uci });
        receive(response);
        if (isGameState(response) && !response.error) await handTurnToModel(app, response, uci);
      } catch (error) {
        setNotice(String(error));
      }
    },
    [app, game, receive],
  );

  return { game, playerSide, notice, stalled, opponentsTurn, pgn, receive, play };
}
