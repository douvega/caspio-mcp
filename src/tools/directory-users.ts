import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { CaspioClient } from "../client.js";
import { assertConfirmed, assertTargetedWhere } from "../safety.js";
import { call, fieldName, id, jsonObject, queryFields, segment } from "./common.js";

export function registerDirectoryUserTools(server: McpServer, client: CaspioClient): void {
  server.registerTool("caspio_list_directory_users", {
    description: "List users in a Caspio directory with optional filtering, selection, and pagination.",
    inputSchema: { directoryId: id, ...queryFields }, annotations: { readOnlyHint: true },
  }, ({ directoryId, ...query }) => call(client, "GET", `/v4/directories/${segment(directoryId)}/users`, { query }));

  server.registerTool("caspio_create_directory_users", {
    description: "Create one or multiple directory users (maximum 1000).",
    inputSchema: { directoryId: id, users: z.array(jsonObject).min(1).max(1000), echo: z.boolean().default(true) },
  }, ({ directoryId, users, echo }) => {
    const bulk = users.length > 1;
    return call(client, "POST", `/v4/directories/${segment(directoryId)}/users${bulk ? "/bulk" : ""}`, { query: { echo }, body: bulk ? users : users[0] });
  });

  server.registerTool("caspio_update_directory_users", {
    description: "Update one directory user by UserGUID or multiple users matching a targeted where condition.",
    inputSchema: { directoryId: id, userId: z.string().optional(), where: z.string().optional(), values: jsonObject, confirmed: z.boolean().optional() },
  }, ({ directoryId, userId, where, values, confirmed }) => {
    if (userId) return call(client, "PATCH", `/v4/directories/${segment(directoryId)}/users/${segment(userId)}`, { body: values });
    assertTargetedWhere(where ?? ""); assertConfirmed(confirmed, "Bulk directory-user update");
    return call(client, "PATCH", `/v4/directories/${segment(directoryId)}/users/bulk`, { body: { where, recordValues: values } });
  });

  server.registerTool("caspio_delete_directory_users", {
    description: "Delete one directory user by UserGUID or users matching a targeted where condition. Requires confirmation.",
    inputSchema: { directoryId: id, userId: z.string().optional(), where: z.string().optional(), confirmed: z.boolean() },
    annotations: { destructiveHint: true, idempotentHint: true },
  }, ({ directoryId, userId, where, confirmed }) => {
    assertConfirmed(confirmed, "Directory-user deletion");
    if (userId) return call(client, "DELETE", `/v4/directories/${segment(directoryId)}/users/${segment(userId)}`);
    assertTargetedWhere(where ?? "");
    return call(client, "DELETE", `/v4/directories/${segment(directoryId)}/users/bulk`, { body: { where } });
  });

  server.registerTool("caspio_activate_directory_user", {
    description: "Activate one directory user by UserGUID.",
    inputSchema: { directoryId: id, userId: z.string().min(1) },
  }, ({ directoryId, userId }) => call(client, "POST", `/v4/directories/${segment(directoryId)}/users/${segment(userId)}/activate`));

  server.registerTool("caspio_directory_user_attachment", {
    description: "Download, upload/replace, or delete a directory-user attachment. Downloads return base64.",
    inputSchema: {
      operation: z.enum(["download", "upload", "delete"]), directoryId: id, userId: z.string().min(1), fieldName,
      filename: z.string().optional(), contentType: z.string().optional(), base64: z.string().optional(), confirmed: z.boolean().optional(),
    },
  }, ({ operation, directoryId, userId, fieldName, filename, contentType, base64, confirmed }) => {
    const path = `/v4/directories/${segment(directoryId)}/users/${segment(userId)}/attachments/${segment(fieldName)}`;
    if (operation === "download") return call(client, "GET", path);
    if (operation === "delete") { assertConfirmed(confirmed, "Directory attachment deletion"); return call(client, "DELETE", path); }
    if (!filename || !base64) throw new Error("filename and base64 are required for attachment upload.");
    return call(client, "PUT", path, { formFile: { bytes: Buffer.from(base64, "base64"), filename, contentType } });
  });

  server.registerTool("caspio_bulk_directory_attachment_metadata", {
    description: "Get or rename directory-user attachment metadata for users matching a targeted condition.",
    inputSchema: { operation: z.enum(["get", "rename"]), directoryId: id, fieldName, where: z.string().min(1), newFileName: z.string().optional(), confirmed: z.boolean().optional() },
    annotations: { readOnlyHint: false },
  }, ({ operation, directoryId, fieldName, where, newFileName, confirmed }) => {
    assertTargetedWhere(where);
    const path = `/v4/directories/${segment(directoryId)}/users/bulk/attachments/${segment(fieldName)}/fileInfo`;
    if (operation === "get") return call(client, "GET", path, { query: { Where: where } });
    assertConfirmed(confirmed, "Bulk directory attachment rename");
    if (!newFileName) throw new Error("newFileName is required for rename.");
    return call(client, "PATCH", path, { query: { Where: where, echo: true }, body: { fileName: newFileName } });
  });
}
