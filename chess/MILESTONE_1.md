# Chess Arena MCP — Milestone 1

## Goal

Play a game as White against an AI model playing Black in a terminal. The project began with a visual board that was slow to rebuild after each move. A persistent, clickable board is the longer-term goal. First, prove that a model can read the current game, submit a move through MCP, and recover when the server rejects a move.

## Layout and boundaries

- Keep `pyproject.toml` in `chess/`. Keep Python modules directly in `chess/` for now; add a `chess_arena/` package when the codebase grows enough to need one.
- `game.py` owns board state, move validation, and history with `python-chess`. Keep it independent of MCP, model providers, and user interfaces.
- `mcp_server.py` exposes the game operations over stdio. Keep games in memory for this milestone. Each server process owns its own games.
- `cli.py` coordinates both players through one MCP connection. Keep model-provider code on the client side. Let the model choose its own moves.
- Use the existing dev container and project conventions. Inspect the files and run the existing checks before changing anything.

## Build order

1. Implement the game logic and the three MCP tools. Verify them through a local MCP client before connecting a model.
2. Wire up the terminal client. Accept a human move, send it through MCP, then let the model read the position and submit Black's reply. Allow a bounded retry after a rejected move. Stop the turn loop when the game is over.
3. Document setup and demo commands in the repo README. Include a short example transcript that identifies any deliberately injected error.

## MCP tool contract

| Tool | Input | Result |
| --- | --- | --- |
| `start_game` | No arguments for a standard game | A new game ID and initial state |
| `get_game` | Game ID | FEN, side to move, legal moves in UCI, move history in SAN, and game status |
| `make_move` | Game ID and a UCI move | Updated state on success. A structured error on rejection, with current legal moves when the game exists. |

Reject malformed or illegal moves, unknown game IDs, and moves after game end. A rejection must leave the board and history intact. Use stable structured responses so another MCP client can use the same tools.

## Done when

- [ ] A human move and a live model reply go through MCP and appear in the same game history.
- [ ] An injected illegal move leaves FEN and history intact. A subsequent legal move continues play.
- [ ] A terminal position such as stalemate causes the client to stop requesting moves.
- [ ] The README explains how to run the demo and labels injected failures in the transcript.

If credentials are unavailable, verify the MCP tools locally and record the live model demo as pending. Keep credentials out of source control.

## Resume after reopening the container

Read this file, inspect the current code and Git status, run the relevant checks, and continue from the first unfinished item. Update the checklist with verified results and leave a short note if work is blocked.

The browser UI, independently connected agents sharing a game, Stockfish analysis, model comparisons, and PGN retrieval are follow-up milestones.
