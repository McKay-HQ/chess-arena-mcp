"""Tests for the in-memory chess game state."""

import unittest

from game import Game, InvalidMoveError


class GameTests(unittest.TestCase):
    def test_initial_state(self) -> None:
        game = Game("test-game")

        state = game.get_state()

        self.assertEqual(game.game_id, "test-game")
        self.assertEqual(state["history"], [])
        self.assertEqual(state["side_to_move"], "white")
        self.assertEqual(state["status"], "in_progress")

    def test_legal_move_updates_state(self) -> None:
        game = Game("test-game")

        state = game.make_move("e2e4")

        self.assertEqual(state["history"], ["e4"])
        self.assertEqual(state["side_to_move"], "black")

    def test_illegal_move_is_rejected_without_state_change(self) -> None:
        game = Game("test-game")
        game.make_move("e2e4")
        state_before = game.get_state()

        with self.assertRaisesRegex(
            InvalidMoveError,
            "Illegal move in the current position",
        ):
            game.make_move("e7e4")

        self.assertEqual(game.get_state(), state_before)


if __name__ == "__main__":
    unittest.main()
