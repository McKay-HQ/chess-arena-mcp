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


class MCPServerTests(unittest.IsolatedAsyncioTestCase):
    async def test_lists_chess_tools_and_arguments(self) -> None:
        async with connect() as session:
            tools = await session.list_tools()
            expected = {
                "start_game": set(),
                "get_game": {"game_id"},
                "make_move": {"game_id", "uci"},
            }
            self.assertEqual({tool.name for tool in tools.tools}, expected.keys())
            for tool in tools.tools:
                with self.subTest(tool=tool.name):
                    properties = tool.inputSchema.get("properties", {})
                    self.assertEqual(properties.keys(), expected[tool.name])
                    self.assertEqual(set(tool.inputSchema.get("required", [])), expected[tool.name])
                    for schema in properties.values():
                        self.assertEqual(schema["type"], "string")

    async def test_returns_structured_state_and_rejection_over_stdio(self) -> None:
        async with connect() as session:
            initial = await call(session, "start_game")
            game_id = initial["game_id"]
            self.assertIsInstance(game_id, str)
            self.assertIs(initial["is_over"], False)
            self.assertIsNone(initial["termination"])

            updated = await call(session, "make_move", game_id=game_id, uci="e2e4")
            self.assertEqual(updated["history"], ["e4"])
            self.assertEqual(await call(session, "get_game", game_id=game_id), updated)

            rejected = await call(session, "make_move", game_id=game_id, uci="e7e4")
            self.assertEqual(rejected["game_id"], game_id)
            self.assertEqual(rejected["error"]["code"], "invalid_move")
            self.assertEqual(rejected["legal_moves"], updated["legal_moves"])
