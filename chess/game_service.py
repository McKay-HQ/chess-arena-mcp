"""Manage in-memory chess games for client adapters."""

from game import InvalidMoveError
from game_manager import GameManager


class GameService:
    """Provide structured game responses for client adapters."""

    def __init__(self) -> None:
        self._game_manager = GameManager()

    def start_game(self) -> dict[str, object]:
        game = self._game_manager.create_game()
        return {"game_id": game.game_id, **game.get_state()}

    def get_game(self, game_id: str) -> dict[str, object]:
        game = self._game_manager.get_game(game_id)
        if game is None:
            return {"game_id": game_id, "error": {"code": "unknown_game"}}
        return {"game_id": game.game_id, **game.get_state()}

    def make_move(self, game_id: str, uci: str) -> dict[str, object]:
        game = self._game_manager.get_game(game_id)
        if game is None:
            return {"game_id": game_id, "error": {"code": "unknown_game"}}
        try:
            state = game.make_move(uci)
        except InvalidMoveError as exc:
            state = game.get_state()
            code = "invalid_move" if state["status"] == "in_progress" else "game_over"
            return {
                "game_id": game.game_id,
                **state,
                "error": {"code": code, "message": str(exc)},
            }
        return {"game_id": game.game_id, **state}
