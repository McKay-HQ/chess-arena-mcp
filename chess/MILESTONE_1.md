# Chess Arena MCP — Milestone 1

## Goal

Play a game as White against an AI model playing Black in a terminal. The project began with a visual board that was slow to rebuild after each move. A persistent, clickable board is the longer-term goal. First, prove that a model can read the current game, submit a move through MCP, and recover when the server rejects a move.

## Layout and boundaries

- List Python dependencies in `chess/requirements.txt` for now. Keep Python modules directly in `chess/` for now.
- `game.py` owns board state, move validation, and history with `python-chess`. Keep it independent of MCP, model providers, and user interfaces.
- `game_manager.py` generates game IDs, passes them to `Game`, and stores games in memory.
- `game_service.py` uses `GameManager` and provides structured responses for starting games, reading state, and submitting moves.
- `mcp_server.py` forwards stdio tool calls to a `GameService` instance. Each server process owns its own games for this milestone.
- `cli.py` coordinates both players through one MCP connection. Keep model-provider code on the client side. Let the model choose its own moves.
- Use the existing dev container and project conventions. Inspect the files and run the existing checks before changing anything.

## Build order

- [x] Implement the game logic and the three MCP tools. Verified with `python -m unittest discover -v`. All 12 tests passed, including nine stdio integration tests covering tool discovery, game state, and move handling.
- [x] Extract the shared game service and test it directly. All nine tests passed with `python -B -m unittest discover -v`, including four service tests and two stdio tests for tool schemas and structured responses.
- [x] Move game ID generation and registration into `GameManager`. All nine tests passed, including distinct game IDs and lookup through the existing MCP tools.
- [x] Add `Game.is_over()` and `Game.get_turn()` for direct backend queries. All 10 tests passed, including turn changes and checkmate.
- [x] Add direct getters for FEN, SAN history, and legal UCI moves. The state snapshot uses the same getters. All 10 tests passed.
- [x] Use board-aware UCI parsing for move validation and handle `ValueError` in the service. All 12 tests passed, including rejection of malformed and null moves and acceptance of castling notation normalized by the parser.
- [x] Have `Game.make_move()` apply a move or raise. `GameService` builds the resulting snapshot for MCP. All 12 tests passed.
- [x] Expose `is_over` and `termination` in game responses. All 12 tests passed, including ongoing games over MCP and checkmate through the service.
- [x] Add `Game.get_termination()` and reuse it in snapshots. All 12 tests passed, including direct checks for an ongoing game and checkmate.
- [x] Move snapshot assembly into `GameService` and remove `Game.get_state()`. All 12 tests passed, including the structured MCP response checks.
- [x] Set the Docker runtime command to `python mcp_server.py`. Built the runtime image, verified all three MCP tools over stdio using its default command, and ran all 12 tests inside the container.
- [x] Prepare the web dev container for the board widget. Built the image and verified Node 22, npm, and Git from the mounted `web/` workspace.
- [ ] Wire up the terminal client. Accept a human move, send it through MCP, then let the model read the position and submit Black's reply. Allow a bounded retry after a rejected move. Stop the turn loop when the game is over.
- [ ] Document setup and demo commands in the repo README. Include a short example transcript that identifies any deliberately injected error.

## MCP tool contract

| Tool | Input | Result |
| --- | --- | --- |
| `start_game` | No arguments for a standard game | A new game ID and initial state |
| `get_game` | Game ID | FEN, side to move, legal moves in UCI, move history in SAN, `is_over` boolean, and `termination` reason or `null` |
| `make_move` | Game ID and a UCI move | Updated state on success. A structured error on rejection, with current legal moves when the game exists. |

Reject malformed or illegal moves, unknown game IDs, and moves after game end. A rejection must leave the board and history intact. Use stable structured responses so another MCP client can use the same tools.

## Done when

- [ ] A human move and a live model reply go through MCP and appear in the same game history.
- [x] An injected illegal move leaves FEN and history intact. A subsequent legal move continues play. Service tests verify both behaviors and rejection after checkmate. A stdio test verifies that a rejected move reaches the client as structured data.
- [ ] A terminal position such as stalemate causes the client to stop requesting moves.
- [ ] The README explains how to run the demo and labels injected failures in the transcript.

If credentials are unavailable, verify the MCP tools locally and record the live model demo as pending. Keep credentials out of source control.

## Resume after reopening the container

Open the host `chess/` folder in VS Code and run **Dev Containers: Reopen in Container**. The configuration mounts the parent repository at `/workspaces/chess-arena-mcp` and opens its `chess/` subfolder. From the container terminal, `git rev-parse --show-toplevel` should return `/workspaces/chess-arena-mcp`.

- [x] Built the dev image and verified the configured mount in Docker. Git found the repository root from `chess/`, and all three game tests passed.
- [x] Added the root README with dev container setup and the test command. All three game tests passed using the VS Code dev container image.
- [x] Verify Codex sign-in from the reopened VS Code container. `codex login status` reported a ChatGPT login. The live model demo is pending terminal client implementation.
- [x] Verify game-owned IDs with the dev container's Python. All 12 tests passed with `python -B -m unittest discover -v`, including the stdio tests for distinct IDs and game lookup. The Docker image installs the test dependencies into the container's Python environment.

Read this file, inspect the current code and Git status, run the relevant checks, and continue from the first unfinished item. Update the checklist with verified results and leave a short note if work is blocked.

The browser UI, independently connected agents sharing a game, Stockfish analysis, model comparisons, and PGN retrieval are follow-up milestones.
