import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CaspioClient } from "./client.js";
import type { CaspioConfig } from "./config.js";
import { buildServerInstructions } from "./instructions.js";
import { toolResult } from "./tool-result.js";
import { registerBridgeTools } from "./tools/bridge.js";
import { registerDesignTools } from "./tools/design.js";
import { registerDirectoryUserTools } from "./tools/directory-users.js";
import { registerRecordTools } from "./tools/records.js";
import { registerSchemaTools } from "./tools/schemas.js";

export function createServer(client: CaspioClient, config: CaspioConfig): McpServer {
  const server = new McpServer(
    { name: "caspio-bridge-mcp", version: "0.2.1" },
    { instructions: buildServerInstructions(config) },
  );

  server.registerTool("caspio_verify_connection", {
    description: "Verify the configured Caspio tenant, API profile, token expiry, and rate-limit shape.",
    annotations: { readOnlyHint: true },
  }, async () => {
    const response = await client.request("GET", "/v4/me");
    const profile = typeof response.data === "object" && response.data !== null ? response.data : { profile: response.data };
    return toolResult({ ...response, data: { ...profile, tablePrefix: config.tablePrefix } });
  });

  registerBridgeTools(server, client);
  registerSchemaTools(server, client);
  registerDesignTools(server, client, config.tablePrefix);
  registerRecordTools(server, client);
  registerDirectoryUserTools(server, client);
  return server;
}
