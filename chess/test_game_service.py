"""Test game operations through the shared service."""

import unittest

from game_service import GameService


class GameServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.service = GameService()

    def test_start_game_returns_distinct_and_independent_games(self) -> None:
        first = self.service.start_game()
        second = self.service.start_game()
        self.assertNotEqual(first["game_id"], second["game_id"])
        self.assertEqual(self.service.get_game(first["game_id"]), first)

        updated = self.service.make_move(first["game_id"], "e2e4")
        self.assertEqual(updated["history"], ["e4"])
        self.assertEqual(self.service.get_game(first["game_id"]), updated)
        self.assertEqual(self.service.get_game(second["game_id"]), second)

    def test_unknown_game_is_rejected(self) -> None:
        expected = {"game_id": "missing", "error": {"code": "unknown_game"}}
        self.assertEqual(self.service.get_game("missing"), expected)
        self.assertEqual(self.service.make_move("missing", "e2e4"), expected)

    def test_rejected_move_preserves_state_and_allows_retry(self) -> None:
        game_id = self.service.start_game()["game_id"]
        rejected_promotion = self.service.make_move(game_id, "e2e4q")
        self.assertEqual(rejected_promotion["error"]["code"], "invalid_move")

        before = self.service.make_move(game_id, "f2f3")
        rejected = self.service.make_move(game_id, "e7e4")
        self.assertEqual(rejected.pop("error")["code"], "invalid_move")
        self.assertEqual(rejected, before)
        self.assertEqual(self.service.get_game(game_id), before)

        updated = self.service.make_move(game_id, "e7e5")
        self.assertEqual(updated["history"], ["f3", "e5"])
        self.assertEqual(self.service.get_game(game_id), updated)

    def test_move_after_checkmate_is_rejected(self) -> None:
        game_id = self.service.start_game()["game_id"]
        for uci in ("f2f3", "e7e5", "g2g4", "d8h4"):
            finished = self.service.make_move(game_id, uci)
        self.assertIs(finished["is_over"], True)
        self.assertEqual(finished["termination"], "checkmate")

        rejected = self.service.make_move(game_id, "g4g5")
        self.assertEqual(rejected.pop("error")["code"], "game_over")
        self.assertEqual(rejected, finished)
        self.assertEqual(self.service.get_game(game_id), finished)
