import { useCallback, useEffect, useRef, useState } from "react";
import type { App } from "@modelcontextprotocol/ext-apps";
import { callGameTool, handTurnToModel } from "./host";
import { isNewerState } from "./game/sync";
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
  const [pending, setPending] = useState(false);
  const [pgn, setPgn] = useState<string | null>(null);
  const latest = useRef<GameState | null>(null);

  const receive = useCallback((response: ToolResponse) => {
    if (isGameState(response)) {
      latest.current = response;
      setGame(response);
      setStalled(false);
      if (response.player_side) setPlayerSide(response.player_side);
    }
    setNotice(response.error ? (response.error.message ?? response.error.code) : null);
  }, []);

  const opponentsTurn = game !== null && !game.is_over && game.side_to_move !== playerSide;

  // Poll while the game is in progress, on either side's turn, so changes made from the chat
  // (a resignation, a move played for the user) reach the board. One request at a time, and
  // responses that arrive after the effect is cleaned up are dropped.
  useEffect(() => {
    if (!app || !game || game.is_over) return;
    let alive = true;
    let polls = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (++polls > MAX_POLLS) return setStalled(true);
      try {
        const response = await callGameTool(app, "get_game", { game_id: game.game_id });
        if (alive && isGameState(response) && isNewerState(response, latest.current)) receive(response);
      } catch (error) {
        if (alive) setNotice(String(error));
      }
      if (alive) timer = setTimeout(poll, POLL_MS);
    };
    timer = setTimeout(poll, POLL_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [app, game, receive]);

  useEffect(() => {
    setPgn(null);
    if (!app || !game?.is_over) return;
    let alive = true;
    callGameTool(app, "get_pgn", { game_id: game.game_id })
      .then((response) => {
        if (alive && "pgn" in response) setPgn(String(response.pgn));
      })
      .catch((error) => alive && setNotice(String(error)));
    return () => {
      alive = false;
    };
  }, [app, game?.game_id, game?.is_over]);

  // The move to tell the model about, kept until the model replies. Hosts gate app messages
  // differently, so the player sends it with a button or by typing in the chat.
  const [handoff, setHandoff] = useState<{ state: GameState; uci: string } | null>(null);
  useEffect(() => {
    if (!opponentsTurn) setHandoff(null);
  }, [opponentsTurn]);

  const play = useCallback(
    async (uci: string) => {
      if (!app || !game || pending) return;
      setPending(true);
      try {
        const response = await callGameTool(app, "make_move", { game_id: game.game_id, uci });
        receive(response);
        if (isGameState(response) && !response.error) setHandoff({ state: response, uci });
      } catch (error) {
        setNotice(String(error));
      } finally {
        setPending(false);
      }
    },
    [app, game, pending, receive],
  );

  const sendToModel = useCallback(async () => {
    if (!app || !handoff) return;
    try {
      await handTurnToModel(app, handoff.state, handoff.uci);
      setHandoff(null);
    } catch {
      setNotice("The host did not send the message. Type “your move” in the chat.");
    }
  }, [app, handoff]);

  return { game, playerSide, notice, stalled, pending, opponentsTurn, pgn, receive, play, canSend: handoff !== null, sendToModel };
}
