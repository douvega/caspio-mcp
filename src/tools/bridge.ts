import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { CaspioClient } from "../client.js";
import { assertConfirmed } from "../safety.js";
import { call, id, segment } from "./common.js";

export function registerBridgeTools(server: McpServer, client: CaspioClient): void {
  server.registerTool("caspio_list_bridge_applications", {
    description: "List Bridge applications accessible to the Caspio API profile.",
    inputSchema: { pageNumber: z.number().int().min(1).optional(), pageSize: z.number().int().min(1).max(1000).optional() },
    annotations: { readOnlyHint: true },
  }, (args) => call(client, "GET", "/v4/bridgeApplications", { query: args }));

  server.registerTool("caspio_get_bridge_application", {
    description: "Get one Bridge application and its metadata.",
    inputSchema: { appId: id }, annotations: { readOnlyHint: true },
  }, ({ appId }) => call(client, "GET", `/v4/bridgeApplications/${segment(appId)}`));

  server.registerTool("caspio_list_bridge_datapages", {
    description: "List DataPages belonging to a Bridge application.",
    inputSchema: { appId: id, pageNumber: z.number().int().min(1).optional(), pageSize: z.number().int().min(1).max(1000).optional() },
    annotations: { readOnlyHint: true },
  }, ({ appId, ...query }) => call(client, "GET", `/v4/bridgeApplications/${segment(appId)}/dataPages`, { query }));

  server.registerTool("caspio_get_bridge_datapage", {
    description: "Get a Bridge DataPage or its deployment code.",
    inputSchema: { appId: id, appKey: id, includeDeploymentCode: z.boolean().default(false) },
    annotations: { readOnlyHint: true },
  }, ({ appId, appKey, includeDeploymentCode }) => call(client, "GET", `/v4/bridgeApplications/${segment(appId)}/dataPages/${segment(appKey)}${includeDeploymentCode ? "/deployment" : ""}`));

  server.registerTool("caspio_set_bridge_datapage_deployment", {
    description: "Deploy or undeploy one DataPage, or all DataPages in a Bridge application. Requires explicit confirmation.",
    inputSchema: {
      appId: id,
      appKey: id.optional().describe("Omit to apply the deployment state to every DataPage in the app"),
      deployed: z.boolean(),
      confirmed: z.boolean().describe("Must be true after confirming the intended deployment change"),
    },
    annotations: { destructiveHint: true, idempotentHint: true },
  }, ({ appId, appKey, deployed, confirmed }) => {
    assertConfirmed(confirmed, "Changing DataPage deployment");
    const suffix = appKey ? `${segment(appKey)}/deployment` : "bulk/deployment";
    return call(client, "PUT", `/v4/bridgeApplications/${segment(appId)}/dataPages/${suffix}`, { body: { deployed } });
  });
}
