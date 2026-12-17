import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { CaspioClient } from "../client.js";
import { call } from "./common.js";

export function registerSchemaTools(server: McpServer, client: CaspioClient): void {
  server.registerTool("caspio_list_schemas", {
    description: "Discover accessible Caspio objects with complete field definitions. Use before querying unfamiliar data.",
    inputSchema: {
      resource: z.enum(["tables", "views", "directories", "outgoingWebhooks"]),
      name: z.string().optional().describe("Case-insensitive name filter"),
      id: z.string().optional().describe("Exact object identifier filter"),
      bridgeAppId: z.string().optional(),
      pageNumber: z.number().int().min(1).optional(),
      pageSize: z.number().int().min(1).max(1000).optional(),
      includeTriggeredActions: z.boolean().optional(),
    }, annotations: { readOnlyHint: true },
  }, ({ resource, name, id, ...rest }) => {
    const singular = resource === "directories" ? "directory" : resource === "outgoingWebhooks" ? "webhook" : resource.slice(0, -1);
    return call(client, "GET", `/v4/schemas/${resource}`, { query: { ...rest, [`${singular}Name`]: name, [`${singular}Id`]: id } });
  });
}
