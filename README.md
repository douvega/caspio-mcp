# caspio-bridge-mcp

A local Model Context Protocol (MCP) server for Caspio Bridge REST API v4. It lets an MCP-compatible AI client work with the Caspio account and API profile configured by each user.

The package does not contain a Caspio tenant, account ID, client ID, or secret. Caspio API-profile permissions remain the authoritative access boundary: if a profile cannot update or delete a resource, the MCP cannot do so either.

## Supported API areas

- Bridge Applications and DataPage deployment
- Schemas
- Table Design and Table Records
- View Design and View Records
- Directory Design and Directory Users
- Single and bulk record/user attachments
- Table password-field operations

## Requirements

- Node.js 20 or newer
- A Caspio REST API profile with OAuth client credentials
- The Integration URL shown in Caspio, such as `xxxxx.caspio.com`

## Receive or clone the package

### From a Git repository or source folder

Clone or copy the project, open a terminal in its root directory, and run:

```bash
node --version
npm ci
npm test
npm run build
```

Node must report version 20 or newer. A successful build creates `dist/index.js`, which is the file the MCP client launches.

This repository intentionally ignores `dist/`, `node_modules/`, `.codex/`, and environment files. Consequently, a fresh clone must run `npm ci` and `npm run build` before it can be configured. Never copy or commit another user's `.codex/config.toml`, `.env` files, client ID, or client secret.

### From an npm package archive

The sender can create a distributable archive from the project root with:

```bash
npm pack
```

The `prepack` script builds the project automatically, and the resulting `.tgz` includes the runtime `dist/`, `README.md`, and `LICENSE` even though `dist/` is ignored by Git. It does not include the optional `.personal-instructions/caspio-architect` project-skill template; use a repository clone or share that folder separately when the recipient also needs those conventions. After extracting the archive, run this inside the extracted `package` directory to install runtime dependencies:

```bash
npm install --omit=dev
```

In either installation method, obtain the exact launcher and working-directory paths from the installed project root:

```bash
pwd
node -p "require('path').resolve('dist/index.js')"
```

Use the first result as the working directory and the second as the MCP launcher argument.

## Configuration

Configure these environment variables in the MCP client. Do not commit them to source control.

```text
CASPIO_INTEGRATION_URL=xxxxx.caspio.com
CASPIO_CLIENT_ID=your-client-id
CASPIO_CLIENT_SECRET=your-client-secret
CASPIO_TABLE_PREFIX=prefix_
```

`CASPIO_INTEGRATION_URL` accepts the hostname displayed by Caspio. An `https://` prefix is also accepted, but paths and non-Caspio domains are rejected.

`CASPIO_TABLE_PREFIX` is optional and literal. Set it to `prefix_` for tables such as `prefix_users`, or leave it empty for names such as `users`. Lookup-table conventions add `lu_` after the configured prefix, producing `prefix_lu_statuses` or `lu_statuses`. The MCP enforces the prefix on newly created tables but does not hide existing accessible tables.

The prefix must be empty or start with a letter and contain only letters, numbers, and underscores. Include the trailing underscore yourself when that is part of the desired convention.

### Codex configuration

For project-scoped configuration, create `.codex/config.toml` in the root of the project that will use Caspio. Add `.codex/` to that consuming project's own `.gitignore` before entering credentials; this MCP repository's `.gitignore` does not protect configuration files located in another repository.

Add the MCP server using the absolute paths obtained above. `command` is `node`; `args` identifies the built server file; and `cwd` is the directory from which the process starts. The server currently uses absolute imports, but setting `cwd` to its installation directory makes the launch context explicit and predictable.

```toml
[mcp_servers.caspio]
command = "node"
args = ["/absolute/path/to/caspio-bridge-mcp/dist/index.js"]
cwd = "/absolute/path/to/caspio-bridge-mcp"

[mcp_servers.caspio.env]
CASPIO_INTEGRATION_URL = "xxxxx.caspio.com"
CASPIO_CLIENT_ID = "your-client-id"
CASPIO_CLIENT_SECRET = "your-client-secret"
CASPIO_TABLE_PREFIX = "prefix_"
```

Each project can use the same server installation and the same MCP name while defining a different `.codex/config.toml` with its own Caspio account, API profile, and table prefix. Keep the configuration in the project that owns those settings. After creating or changing the file, restart or reload the Codex project so the MCP process is launched with the new configuration.

### Claude Desktop configuration

```json
{
  "mcpServers": {
    "caspio": {
      "command": "node",
      "args": ["/absolute/path/to/caspio-bridge-mcp/dist/index.js"],
      "cwd": "/absolute/path/to/caspio-bridge-mcp",
      "env": {
        "CASPIO_INTEGRATION_URL": "xxxxx.caspio.com",
        "CASPIO_CLIENT_ID": "your-client-id",
        "CASPIO_CLIENT_SECRET": "your-client-secret",
        "CASPIO_TABLE_PREFIX": "prefix_"
      }
    }
  }
}
```

Save the file and restart Claude Desktop so it launches the server.

## Verify the connection

In the MCP client, ask the AI to use the configured Caspio MCP to show the account/API-profile information or list schemas. Verify the returned Caspio hostname and API profile before authorizing any mutation. If the server does not appear:

1. Confirm `node --version` is 20 or newer.
2. Confirm the absolute `dist/index.js` path exists.
3. Run `npm run build` again if `dist/` is missing or the source changed.
4. Confirm all three required credential variables are present in the client configuration.
5. Restart or reload the MCP client after editing its configuration.

The server communicates over standard input/output and is intended to be launched by an MCP client. Running `node /absolute/path/to/dist/index.js` directly normally waits silently for an MCP client connection; that behavior is not an interactive command-line interface.

## Safety and authentication

- OAuth uses the client-credentials flow. Access tokens are cached in memory and renewed before expiry.
- Credentials and tokens are never logged or persisted by the MCP.
- Requests are restricted to HTTPS Caspio tenant hostnames and v4 API paths.
- Bulk mutations reject missing and common always-true filters.
- Destructive operations require `confirmed=true`.
- Caspio control-panel API-profile permissions govern every request.
- Caspio v4 cannot create or modify views or relationships, or associate a table with a Bridge application. Complete those structural steps manually in the Caspio control panel.
- Every table and field created through this MCP requires a specific description.
- Every table automatically contains Caspio's non-editable `PK_ID`; additional GUID or AUTONUMBER identity fields do not replace it.

For a bulk update or deletion, first query records with the identical `where` condition and review the result. Caspio record filters use supported T-SQL expressions; use exact field names discovered through the schema tool.

## Development

```bash
npm run typecheck
npm test
npm run build
```

Run `npm run build` after every source-code change so `dist/` matches `src/`. Changes limited to documentation or `.personal-instructions/` do not require rebuilding the Node server.
