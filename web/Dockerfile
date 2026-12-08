FROM node:22-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates git \
    && rm -rf /var/lib/apt/lists/* \
    && git config --system --add safe.directory /workspaces/chess-arena-mcp

WORKDIR /workspaces/chess-arena-mcp/web

RUN install -d -o node -g node node_modules \
    && install -d -m 0700 -o node -g node /home/node/.codex
