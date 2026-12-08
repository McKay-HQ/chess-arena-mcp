# Chess Arena MCP

Chess Arena MCP exposes standard chess games to MCP-compatible clients. The server uses `python-chess` for move validation and keeps games in memory for the lifetime of the server process.

## Connect an MCP client over stdio

From the repository root, build the image.

```sh
docker build --target runtime -t chess-arena-mcp chess
```

Register the following command in your MCP host. This example uses the `mcpServers` JSON format. Use the equivalent stdio command and arguments if your host uses a different format.

```json
{
  "mcpServers": {
    "chess-arena": {
      "command": "docker",
      "args": ["run", "--rm", "-i", "--network", "none", "chess-arena-mcp"]
    }
  }
}
```

The host launches the server and exchanges MCP messages on its standard streams. Keep `-i` so Docker leaves stdin open. To run without Docker, install `chess/requirements.txt` in a Python environment and configure the host to launch that interpreter with the absolute path to `chess/mcp_server.py` as its argument.

### Verify the tools

1. List the tools and confirm that `start_game`, `get_game`, and `make_move` appear.
2. Call `start_game` with `{}`. Save the returned `game_id` and use it in all subsequent calls. The initial `result` is `*`.
3. Call `make_move` with the `game_id` and `uci` set to `e2e4`. Call `get_game` with the same ID and confirm that the history contains `e4` and Black is to move.
4. Deliberately submit the illegal move `e7e4`. Expect `error.code` to be `invalid_move` and check that the FEN and history match the previous `get_game` response.
5. Retry with `f7f6`, then play `d2d4`, `g7g5`, and `d1h5` in order. The final response has `is_over: true`, `termination: "checkmate"`, and `result: "1-0"`.

For live acceptance, ask a model in the MCP host to start a game, play Black, and wait for you to supply White's moves. Have the model read the latest state and submit each of its moves through `make_move`. Use one `game_id` until `is_over` is true. Model access is managed by the host. The automated suite verifies the protocol and chess behavior, and live model play is tracked in the [milestone checklist](chess/MILESTONE_1.md).

## Remote clients and Streamable HTTP

The current stdio server is suitable for a host that can launch a local subprocess. A client that accepts only a remote URL needs a deployed Streamable HTTP endpoint. The Python MCP SDK supports serving the same FastMCP tools over `streamable-http` with an endpoint such as `/mcp`. Remote support would require a server entry point for that transport, a reachable HTTPS URL, host and Origin validation, and authentication and access controls appropriate to the client. Test initialization, tool discovery and calls, and rejected-move recovery with the target client. [Python MCP SDK v1 documentation](https://github.com/modelcontextprotocol/python-sdk/tree/v1.x#streamable-http-transport) · [MCP transport specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)

MCP transport sessions and chess game IDs serve different purposes. A remote deployment would need one server process to retain in-memory games across requests, or shared storage to make game IDs work across workers. It would also need game-level authorization before multiple untrusted clients share a server. Streamable HTTP has been evaluated for this milestone and is pending implementation.

## Run the tests

Open `chess/` in VS Code and run **Dev Containers: Reopen in Container**. In the container terminal, run:

```sh
python -B -m unittest discover -v
```

See the [roadmap](ROADMAP.md) and [Milestone 1 checklist](chess/MILESTONE_1.md) for project status.
