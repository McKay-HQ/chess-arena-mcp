"""Expose in-memory chess games through a local stdio MCP server."""

from uuid import uuid4

from mcp.server.fastmcp import FastMCP

from game import Game, InvalidMoveError


mcp = FastMCP("Chess Arena")
games: dict[str, Game] = {}


@mcp.tool()
def start_game() -> dict[str, object]:
    """Start a standard chess game and return its ID and initial state."""
    game_id = uuid4().hex
    game = Game()
    games[game_id] = game
    return {"game_id": game_id, **game.get_state()}


@mcp.tool()
def get_game(game_id: str) -> dict[str, object]:
    """Read the current position, legal moves, history, and status."""
    game = games.get(game_id)
    if game is None:
        return {"game_id": game_id, "error": {"code": "unknown_game"}}
    return {"game_id": game_id, **game.get_state()}


@mcp.tool()
def make_move(game_id: str, uci: str) -> dict[str, object]:
    """Submit a UCI move, such as e2e4 or e7e8q, to an existing game."""
    game = games.get(game_id)
    if game is None:
        return {"game_id": game_id, "error": {"code": "unknown_game"}}
    try:
        state = game.make_move(uci)
    except InvalidMoveError as exc:
        state = game.get_state()
        code = "invalid_move" if state["status"] == "in_progress" else "game_over"
        return {"game_id": game_id, **state, "error": {"code": code, "message": str(exc)}}
    return {"game_id": game_id, **state}


if __name__ == "__main__":
    mcp.run(transport="stdio")
