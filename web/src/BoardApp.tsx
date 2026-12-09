import { useEffect, useState } from "react";
import { useApp } from "@modelcontextprotocol/ext-apps/react";
import { Board } from "./components/Board";
import { Controls } from "./components/Controls";
import { MaterialRow } from "./components/MaterialRow";
import { MoveList } from "./components/MoveList";
import { PgnExport } from "./components/PgnExport";
import { otherSide, type GameState, type Side, type ToolResponse } from "./game/types";
import { useGame } from "./useGame";

export function BoardApp() {
  const [shown, setShown] = useState<ToolResponse | null>(null);
  const { app, isConnected, error } = useApp({
    appInfo: { name: "chess-arena-board", version: "0.1.0" },
    capabilities: {},
    onAppCreated: (created) => {
      created.ontoolresult = (result) => setShown((result.structuredContent as ToolResponse | undefined) ?? null);
    },
  });
  const { game, playerSide, notice, stalled, opponentsTurn, pgn, receive, play } = useGame(app);
  const [bottomSide, setBottomSide] = useState<Side>("white");

  useEffect(() => {
    if (shown) receive(shown);
  }, [shown, receive]);

  useEffect(() => setBottomSide(playerSide), [playerSide]);

  if (error) return <p className="status">Could not connect: {error.message}</p>;
  if (!isConnected || !app) return <p className="status">Connecting…</p>;
  if (!game) return <p className="status">{notice ?? "Waiting for the game…"}</p>;

  return (
    <main className="board-app">
      <MaterialRow fen={game.fen} side={otherSide(bottomSide)} />
      <Board
        fen={game.fen}
        legalMoves={game.legal_moves}
        bottomSide={bottomSide}
        playerSide={playerSide}
        interactive={!game.is_over && game.side_to_move === playerSide}
        onMove={play}
      />
      <MaterialRow fen={game.fen} side={bottomSide} />
      <p className="info">{notice ?? lastMove(game)}</p>
      <p className="status">{status(game, opponentsTurn, stalled)}</p>
      <MoveList history={game.history} />
      {pgn && <PgnExport pgn={pgn} />}
      <Controls app={app} onFlip={() => setBottomSide(otherSide)} />
    </main>
  );
}

function lastMove(game: GameState): string {
  return game.history.length ? `Last move: ${game.history[game.history.length - 1]}` : "No moves yet";
}

function status(game: GameState, opponentsTurn: boolean, stalled: boolean): string {
  if (game.is_over) return `Game over: ${game.termination}, ${game.result}`;
  if (stalled) return "Stopped waiting. Ask the model to show the board again.";
  if (opponentsTurn) return "Waiting for the opponent's move…";
  return "Your move";
}
