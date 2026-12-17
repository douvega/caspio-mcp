import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { CaspioClient } from "../client.js";
import { assertConfirmed } from "../safety.js";
import { assertFieldDefinition, assertTableDefinition } from "../schema-policy.js";
import { call, fieldName, id, jsonObject, segment } from "./common.js";

const designResource = z.enum(["tables", "views", "directories"]);

export function registerDesignTools(server: McpServer, client: CaspioClient, tablePrefix: string): void {
  server.registerTool("caspio_list_design_objects", {
    description: "List table, view, or directory design objects visible to the API profile.",
    inputSchema: { resource: designResource, pageNumber: z.number().int().min(1).optional(), pageSize: z.number().int().min(1).max(1000).optional() },
    annotations: { readOnlyHint: true },
  }, ({ resource, ...query }) => call(client, "GET", `/v4/${resource}`, { query }));

  server.registerTool("caspio_get_design_object", {
    description: "Get one table, view, or directory, optionally listing or retrieving its fields.",
    inputSchema: {
      resource: designResource,
      objectId: id,
      field: fieldName.optional().describe("Use '*' to list all fields, a field name for one field, or omit for the object"),
    }, annotations: { readOnlyHint: true },
  }, ({ resource, objectId, field }) => {
    const suffix = field === undefined ? "" : field === "*" ? "/fields" : `/fields/${segment(field)}`;
    return call(client, "GET", `/v4/${resource}/${segment(objectId)}${suffix}`);
  });

  server.registerTool("caspio_create_table", {
    description: "Create a described Caspio table using v4 camelCase properties. The configured table prefix is enforced.",
    inputSchema: { table: jsonObject },
  }, ({ table }) => {
    assertTableDefinition(table, tablePrefix);
    return call(client, "POST", "/v4/tables", { body: table });
  });

  server.registerTool("caspio_create_design_field", {
    description: "Create a specifically described field on a table or directory using v4 camelCase properties. Views do not support field creation.",
    inputSchema: { resource: z.enum(["tables", "directories"]), objectId: id, field: jsonObject },
  }, ({ resource, objectId, field }) => {
    assertFieldDefinition(field);
    return call(client, "POST", `/v4/${resource}/${segment(objectId)}/fields`, { body: field });
  });

  server.registerTool("caspio_update_design_field", {
    description: "Update a table or directory field using a partial v4 field request.",
    inputSchema: { resource: z.enum(["tables", "directories"]), objectId: id, fieldName, changes: jsonObject },
  }, ({ resource, objectId, fieldName, changes }) => call(client, "PATCH", `/v4/${resource}/${segment(objectId)}/fields/${segment(fieldName)}`, { body: changes }));

  server.registerTool("caspio_delete_design_field", {
    description: "Permanently delete a table or directory field. Caspio API-profile permissions still govern access. Requires explicit confirmation.",
    inputSchema: { resource: z.enum(["tables", "directories"]), objectId: id, fieldName, confirmed: z.boolean() },
    annotations: { destructiveHint: true, idempotentHint: true },
  }, ({ resource, objectId, fieldName, confirmed }) => {
    assertConfirmed(confirmed, "Deleting a field");
    return call(client, "DELETE", `/v4/${resource}/${segment(objectId)}/fields/${segment(fieldName)}`);
  });
}
