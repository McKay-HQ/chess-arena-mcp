"""Manage in-memory chess games for client adapters."""

from game import Game
from game_manager import GameManager


class GameService:
    """Provide structured game responses for client adapters."""

    def __init__(self) -> None:
        self._game_manager = GameManager()

    def start_game(self) -> dict[str, object]:
        game = self._game_manager.create_game()
        return self._game_state(game)

    def get_game(self, game_id: str) -> dict[str, object]:
        game = self._game_manager.get_game(game_id)
        if game is None:
            return {"game_id": game_id, "error": {"code": "unknown_game"}}
        return self._game_state(game)

    def make_move(self, game_id: str, uci: str) -> dict[str, object]:
        game = self._game_manager.get_game(game_id)
        if game is None:
            return {"game_id": game_id, "error": {"code": "unknown_game"}}
        try:
            game.make_move(uci)
        except ValueError as exc:
            state = self._game_state(game)
            code = "game_over" if state["is_over"] else "invalid_move"
            return {
                **state,
                "error": {"code": code, "message": str(exc)},
            }
        return self._game_state(game)

    @staticmethod
    def _game_state(game: Game) -> dict[str, object]:
        return {
            "game_id": game.game_id,
            "fen": game.get_fen(),
            "side_to_move": game.get_turn(),
            "legal_moves": game.get_legal_moves(),
            "history": game.get_history(),
            "is_over": game.is_over(),
            "termination": game.get_termination(),
            "result": game.get_result(),
        }
