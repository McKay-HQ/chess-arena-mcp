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

The host launches the server and exchanges MCP messages on its standard streams. Keep `-i` so Docker leaves stdin open.

### Run without Docker

Use Python 3.12 or later. From the repository root, create a virtual environment and install the dependencies.

```sh
python -m venv .venv
. .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r chess/requirements.txt
```

Register the virtual environment's interpreter as the command and the server script as its argument. Use absolute paths. On Windows, the interpreter is `.venv\Scripts\python.exe`.

```json
{
  "mcpServers": {
    "chess-arena": {
      "command": "/absolute/path/to/chess-arena-mcp/.venv/bin/python",
      "args": ["/absolute/path/to/chess-arena-mcp/chess/mcp_server.py"]
    }
  }
}
```

Run the tests from `chess/` with `python -B -m unittest discover -v`.

### Verify the tools

1. List the tools and confirm that `start_game`, `get_game`, `make_move`, `resign`, `get_pgn`, and `show_board` appear.
2. Call `start_game` with `{}`. Save the returned `game_id` and use it in all subsequent calls. The initial `result` is `*`.
3. Call `make_move` with the `game_id` and `uci` set to `e2e4`. Call `get_game` with the same ID and confirm that the history contains `e4` and Black is to move.
4. Deliberately submit the illegal move `e7e4`. Expect `error.code` to be `invalid_move` and check that the FEN and history match the previous `get_game` response.
5. Retry with `f7f6`, then play `d2d4`, `g7g5`, and `d1h5` in order. The final response has `is_over: true`, `termination: "checkmate"`, and `result: "1-0"`.
6. Start another game and call `resign` with its `game_id` and `side` set to `white`. Expect `termination: "resignation"`, `result: "0-1"`, and no legal moves.
7. Call `get_pgn` with the same `game_id`. Expect PGN text with `[Result "0-1"]`, `[Termination "normal"]`, and a closing `{ resignation }` comment, ready to paste into an analysis tool.
8. Call `start_game` with `fen` set to `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1`. Expect Black to move, an empty history, `initial_fen` equal to that FEN, and `custom_start: true`. A standard game reports the standard `initial_fen` and `custom_start: false`. `history` always lists the moves played since `initial_fen`. After `e7e5`, `get_pgn` includes `[SetUp "1"]` and the starting `[FEN ...]` and ends with `1... e5 *`. A malformed or illegal FEN returns `error.code` `invalid_fen` and starts no game.

### Why rejected moves are not tool errors

A rejected move returns a normal tool result with an `error` field, not an MCP error result (`isError: true`). Many hosts show the model only the text of an error result. A normal result carries the unchanged game state with the error, including the FEN and `legal_moves`, so the model can choose a legal move and retry without calling `get_game` again.

For live acceptance, ask a model in the MCP host to start a game, play Black, and wait for you to supply White's moves. Have the model read the latest state and submit each of its moves through `make_move`. Use one `game_id` until `is_over` is true. Model access is managed by the host. The automated suite verifies the protocol and chess behavior, and live model play is tracked in the [milestone checklist](chess/MILESTONE_1.md).

## Try a remote MCP connection with ngrok

Install the ngrok agent on the Docker host, configure your account authtoken locally, and copy your assigned HTTPS domain from the ngrok dashboard. Build the Docker image from the repository root using the command above. Replace `YOUR_NGROK_DOMAIN` with the hostname alone.

```sh
docker run --rm -p 127.0.0.1:8000:8000 -e CHESS_MCP_PUBLIC_HOST=YOUR_NGROK_DOMAIN chess-arena-mcp python mcp_server.py --transport streamable-http --host 0.0.0.0
```

The server listens on port 8000 by default. To use another port, add `--port` and change the container port in `-p` to match.

For a test client that can send an `Authorization: Basic` header, save this ngrok Traffic Policy outside the repository as `chess-ngrok.yml`. Replace the password with a unique secret. [ngrok Basic Auth policy](https://ngrok.com/docs/gateway/traffic-policy/actions/basic-auth)

```yaml
on_http_request:
  - actions:
      - type: basic-auth
        config:
          credentials:
            - 'chess:REPLACE_WITH_A_UNIQUE_PASSWORD'
```

In a second terminal, start the tunnel with the same domain and the path to your policy file.

```sh
ngrok http http://127.0.0.1:8000 --url=https://YOUR_NGROK_DOMAIN --traffic-policy-file=PATH_TO_CHESS_NGROK_YML --inspect=false
```

Register `https://YOUR_NGROK_DOMAIN/mcp` as a Streamable HTTP server in the MCP host and configure the Basic Auth header there. Confirm that an unauthenticated request receives `401`, then run the tool verification steps above through the tunnel. If your host requires OAuth, use a compatible authorization setup before the remote test. This Basic Auth policy is for hosts that support custom headers. [ngrok Windows install](https://ngrok.com/download/windows) · [MCP transport specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)

Chess games remain in memory in one server process and are shared by game ID across HTTP requests. Restarting the server clears all games. Use this tunnel for a trusted test client. Shared access for untrusted clients would require game-level authorization.

### Play on the board in claude.ai

claude.ai cannot send custom headers, so start the tunnel without the `--traffic-policy-file` option. Anyone with the URL can then reach the server, so stop the tunnel when you finish testing.

1. In claude.ai, open **Customize → Connectors**, choose **Add → Add custom connector**, enter `https://YOUR_NGROK_DOMAIN/mcp`, and set the sign-in method to **No sign-in**.
2. In a new chat, turn on the connector from **+ → Connectors** and ask Claude to start a game and show the board.
3. After each move, choose **Send to model** on the board or type "your move" in the chat.
4. When claude.ai asks to approve the board's message, choose **Allow once**. In testing, **Always allow** delayed later messages, and some failed or arrived twice. If you already chose it, removing and re-adding the connector may reset it.

claude.ai also limits how many app messages it accepts per hour. When it reports the limit, type "your move" in the chat instead.

claude.ai caches the board by its URI. The server puts a hash of `board.html` in that URI, so a rebuilt board loads in a new chat after you remove and re-add the connector.

### Play on the board in ChatGPT

In ChatGPT web, add `https://YOUR_NGROK_DOMAIN/mcp` as a custom connector with no authentication, then ask for a game and the board as above. **Send to model** posts the move without an approval prompt.

### Require sign-in with Auth0

With Auth0 settings, the server acts as an OAuth resource server. Hosts such as claude.ai and ChatGPT sign the user in through Auth0 and send an access token on every request. The server only checks tokens. It never issues them. Without these settings, auth stays off, as in the sections above.

| Variable | Value |
| --- | --- |
| `AUTH0_DOMAIN` | The tenant's hostname alone, such as `chess-arena.us.auth0.com`. |
| `MCP_RESOURCE_URL` | The MCP URL exactly as you enter it in the host: `https://YOUR_NGROK_DOMAIN/mcp`. Use https, a lowercase host, and no port, trailing slash, or fragment. |
| `REQUIRED_SCOPES` | Optional. Space-separated scopes every token must carry, such as `chess:play`. |

Set up the Auth0 tenant once in the dashboard:

1. Under **Applications → APIs**, create an API whose **Identifier** equals `MCP_RESOURCE_URL`, with RS256 signing. Auth0 cannot change an identifier later, so a new domain needs a new API. Turn on **Allow Offline Access** so hosts receive refresh tokens. Add any `REQUIRED_SCOPES` as the API's permissions.
2. Under **Settings → Advanced**, turn on **Resource Parameter Compatibility Profile**. Hosts send the standard `resource` parameter, not Auth0's `audience`, and without this profile Auth0 does not issue a token for the API.
3. Let hosts register. Under **Settings → Advanced**, turn on **Dynamic Client Registration**, and **Client ID Metadata Document Registration** with **Dynamic CIMD Registration** if offered. Make the login connection, such as Google, a domain-level connection so registered clients can use it. Or create an application yourself and enter its client ID in the host's connector dialog.
4. On any application you create, add the allowed callback URLs `https://claude.ai/api/mcp/auth_callback` and `https://claude.com/api/mcp/auth_callback`, and the callback URL ChatGPT shows when you add the connector.

Start the server with the settings. Keep them in an env file outside the repository if you prefer `--env-file`.

```sh
docker run --rm -p 127.0.0.1:8000:8000 -e CHESS_MCP_PUBLIC_HOST=YOUR_NGROK_DOMAIN -e AUTH0_DOMAIN=YOUR_TENANT.us.auth0.com -e MCP_RESOURCE_URL=https://YOUR_NGROK_DOMAIN/mcp chess-arena-mcp python mcp_server.py --transport streamable-http --host 0.0.0.0
```

Start ngrok without a traffic policy, as for claude.ai above. Before adding the connector, check the tunnel:

```sh
curl -i -X POST https://YOUR_NGROK_DOMAIN/mcp
curl https://YOUR_NGROK_DOMAIN/.well-known/oauth-protected-resource/mcp
```

The first returns `401` with `WWW-Authenticate: Bearer ... resource_metadata="https://YOUR_NGROK_DOMAIN/.well-known/oauth-protected-resource/mcp"`. The second returns JSON whose `resource` is your MCP URL and whose `authorization_servers` lists `https://YOUR_TENANT.us.auth0.com/`. Then add the connector in the host with OAuth sign-in, or with your own client ID if you skipped registration.

Signing in proves who is calling, but games are not yet tied to users. Anyone who signs in can use any game ID. Per-user games come with player roles in Milestone 3.

## Run the tests

Open `chess/` in VS Code and run **Dev Containers: Reopen in Container**. In the container terminal, run:

```sh
python -B -m unittest discover -v
```

To run the suite without the dev container, build the runtime image as shown above and mount `chess/` into it from the repository root. The image itself leaves out the test files.

```sh
docker run --rm -v "$PWD/chess:/app:ro" chess-arena-mcp python -B -m unittest discover -v
```

## Build the board

The interactive board's source is in `web/`: React and TypeScript, built by Vite into one self-contained HTML file, as MCP Apps require. Open `web/` in VS Code and run **Dev Containers: Reopen in Container**. In the container terminal, run:

```sh
npm install
npm test
npm run build
```

The build writes `web/dist/index.html`. To ship it, copy it into the chess server from the repository root, then rebuild the chess image.

```sh
cp web/dist/index.html chess/ui/board.html
```

The chess server serves `chess/ui/board.html` as is and does not depend on `web/`. The copied file is generated, so review changes in `web/src/`.

See the [roadmap](ROADMAP.md) and [Milestone 1 checklist](chess/MILESTONE_1.md) for project status.
