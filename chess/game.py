"""In-memory chess game state and move validation."""

from uuid import uuid4

import chess


class InvalidMoveError(ValueError):
    """Raised when a move cannot be applied to the current game."""


class Game:
    """A single chess game, independent of MCP and model providers."""

    def __init__(self) -> None:
        self._game_id = uuid4().hex
        self._board = chess.Board()

    @property
    def game_id(self) -> str:
        """Return the stable identifier assigned when the game was created."""
        return self._game_id

    def get_state(self) -> dict[str, object]:
        """Return the current position and its legal moves in a JSON-friendly form."""
        outcome = self._board.outcome()
        history: list[str] = []
        replay_board = self._board.root()
        for move in self._board.move_stack:
            history.append(replay_board.san(move))
            replay_board.push(move)

        status = (
            "in_progress"
            if outcome is None
            else outcome.termination.name.lower()
        )

        return {
            "fen": self._board.fen(),
            "side_to_move": "white" if self._board.turn is chess.WHITE else "black",
            "legal_moves": sorted(move.uci() for move in self._board.legal_moves),
            "history": history,
            "status": status,
        }

    def make_move(self, uci: str) -> dict[str, object]:
        """Validate and apply a UCI move, returning the updated game state.

        Rejected moves do not change the board or move history.
        """
        if self._board.outcome() is not None:
            raise InvalidMoveError("Cannot make a move after the game is over.")
        if not isinstance(uci, str):
            raise InvalidMoveError("Move must be a UCI string.")

        try:
            move = chess.Move.from_uci(uci)
        except ValueError as exc:
            raise InvalidMoveError(f"Malformed UCI move: {uci!r}.") from exc

        if move not in self._board.legal_moves:
            raise InvalidMoveError(f"Illegal move in the current position: {uci!r}.")

        self._board.push(move)
        return self.get_state()
