"""Exercise the chess tools over a real stdio connection."""

from contextlib import asynccontextmanager
from pathlib import Path
import sys
import unittest

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


@asynccontextmanager
async def connect():
    server = StdioServerParameters(
        command=sys.executable,
        args=[str(Path(__file__).with_name("mcp_server.py"))],
    )
    async with stdio_client(server) as (reader, writer):
        async with ClientSession(reader, writer) as session:
            await session.initialize()
            yield session


async def call(session, name, **arguments):
    result = await session.call_tool(name, arguments)
    if result.isError or result.structuredContent is None:
        raise RuntimeError(f"{name} did not return a structured response: {result.content}")
    return result.structuredContent


async def play_to_checkmate(session, game_id):
    for uci in ("f2f3", "e7e5", "g2g4", "d8h4"):
        await call(session, "make_move", game_id=game_id, uci=uci)


class MCPServerTests(unittest.IsolatedAsyncioTestCase):
    async def test_lists_chess_tools(self) -> None:
        async with connect() as session:
            tools = await session.list_tools()
            self.assertEqual(
                {tool.name for tool in tools.tools},
                {"start_game", "get_game", "make_move"},
            )

    async def test_start_game_assigns_distinct_ids(self) -> None:
        async with connect() as session:
            first = await call(session, "start_game")
            second = await call(session, "start_game")
            self.assertNotEqual(first["game_id"], second["game_id"])

    async def test_get_game_returns_initial_state(self) -> None:
        async with connect() as session:
            initial = await call(session, "start_game")
            self.assertEqual(await call(session, "get_game", game_id=initial["game_id"]), initial)

    async def test_get_game_rejects_unknown_id(self) -> None:
        async with connect() as session:
            result = await call(session, "get_game", game_id="missing")
            self.assertEqual(result["error"]["code"], "unknown_game")

    async def test_make_move_rejects_unknown_id(self) -> None:
        async with connect() as session:
            result = await call(session, "make_move", game_id="missing", uci="e2e4")
            self.assertEqual(result["error"]["code"], "unknown_game")

    async def test_make_move_rejects_illegal_move(self) -> None:
        async with connect() as session:
            game = await call(session, "start_game")
            result = await call(session, "make_move", game_id=game["game_id"], uci="e2e4q")
            self.assertEqual(result["error"]["code"], "invalid_move")

    async def test_rejected_move_preserves_stored_state(self) -> None:
        async with connect() as session:
            game = await call(session, "start_game")
            game_id = game["game_id"]
            before = await call(session, "make_move", game_id=game_id, uci="f2f3")
            await call(session, "make_move", game_id=game_id, uci="e7e4")
            self.assertEqual(await call(session, "get_game", game_id=game_id), before)

    async def test_legal_retry_updates_stored_history(self) -> None:
        async with connect() as session:
            game = await call(session, "start_game")
            game_id = game["game_id"]
            await call(session, "make_move", game_id=game_id, uci="f2f3")
            await call(session, "make_move", game_id=game_id, uci="e7e4")
            await call(session, "make_move", game_id=game_id, uci="e7e5")
            stored = await call(session, "get_game", game_id=game_id)
            self.assertEqual(stored["history"], ["f3", "e5"])

    async def test_make_move_rejects_move_after_checkmate(self) -> None:
        async with connect() as session:
            game = await call(session, "start_game")
            game_id = game["game_id"]
            await play_to_checkmate(session, game_id)
            rejected = await call(session, "make_move", game_id=game_id, uci="g4g5")
            self.assertEqual(rejected["error"]["code"], "game_over")
