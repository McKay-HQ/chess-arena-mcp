"""Expose in-memory chess games through a local stdio MCP server."""

from mcp.server.fastmcp import FastMCP

from game_service import GameService


mcp = FastMCP("Chess Arena")
game_service = GameService()


@mcp.tool()
def start_game() -> dict[str, object]:
    """Start a standard chess game and return its ID and initial state."""
    return game_service.start_game()


@mcp.tool()
def get_game(game_id: str) -> dict[str, object]:
    """Read the position, legal moves, history, game result, and termination reason."""
    return game_service.get_game(game_id)


@mcp.tool()
def make_move(game_id: str, uci: str) -> dict[str, object]:
    """Submit a UCI move, such as e2e4 or e7e8q, to an existing game."""
    return game_service.make_move(game_id, uci)


if __name__ == "__main__":
    mcp.run(transport="stdio")
