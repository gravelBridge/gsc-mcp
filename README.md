# gsc-mcp

An MCP server that exposes Google Search Console as tools for Claude and other MCP clients. Runs locally over stdio.

## Tools

- `list_sites` — list verified Search Console properties
- `query_search_analytics` — clicks/impressions/CTR/position by query, page, country, device, date…
- `list_sitemaps`, `get_sitemap`, `submit_sitemap`, `delete_sitemap`
- `inspect_url` — URL Inspection API

## Setup

1. Install deps:

   ```bash
   bun install
   ```

2. Create OAuth credentials and a refresh token:
   - In Google Cloud Console, enable the **Search Console API** on your project.
   - Create an **OAuth 2.0 Client ID** of type "Desktop app". Note the client ID and secret.
   - Mint a refresh token with scope `https://www.googleapis.com/auth/webmasters` (e.g. via the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/) — click the gear, check "Use your own OAuth credentials", paste the client ID/secret, authorize the scope, then exchange for tokens).

3. Copy `.env.example` to `.env` and fill in:

   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   GOOGLE_REFRESH_TOKEN=...
   ```

   Bun auto-loads `.env`, no dotenv required.

## Run

```bash
bun run start
```

Inspect interactively:

```bash
bun run inspect
```

## Add to an MCP client

The server speaks stdio. Point your client at `bun run /absolute/path/to/gsc-mcp/index.ts` with the three env vars set. Use an absolute path to the `bun` binary (`which bun`) if your client doesn't inherit your shell `PATH`.

### Claude Code

```bash
claude mcp add gsc \
  --env GOOGLE_CLIENT_ID=... \
  --env GOOGLE_CLIENT_SECRET=... \
  --env GOOGLE_REFRESH_TOKEN=... \
  -- bun run /absolute/path/to/gsc-mcp/index.ts
```

Add `--scope user` to make it available across all projects.

### Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "gsc": {
      "command": "bun",
      "args": ["run", "/absolute/path/to/gsc-mcp/index.ts"],
      "env": {
        "GOOGLE_CLIENT_ID": "...",
        "GOOGLE_CLIENT_SECRET": "...",
        "GOOGLE_REFRESH_TOKEN": "..."
      }
    }
  }
}
```

### Cursor

Edit `~/.cursor/mcp.json` (global) or `.cursor/mcp.json` (per-project). Same `mcpServers` shape as Claude Desktop above.

### VS Code (Copilot)

Edit `.vscode/mcp.json` — note the key is `servers`, not `mcpServers`:

```json
{
  "servers": {
    "gsc": {
      "type": "stdio",
      "command": "bun",
      "args": ["run", "/absolute/path/to/gsc-mcp/index.ts"],
      "env": {
        "GOOGLE_CLIENT_ID": "...",
        "GOOGLE_CLIENT_SECRET": "...",
        "GOOGLE_REFRESH_TOKEN": "..."
      }
    }
  }
}
```

### Other clients

Any stdio-capable MCP client works — supply the same `command`, `args`, and `env` in whatever shape it expects.
