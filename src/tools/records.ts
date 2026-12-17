import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { CaspioClient } from "../client.js";
import { assertConfirmed, assertTargetedWhere } from "../safety.js";
import { call, fieldName, id, jsonObject, queryFields, segment } from "./common.js";

const recordResource = z.enum(["tables", "views"]);

export function registerRecordTools(server: McpServer, client: CaspioClient): void {
  server.registerTool("caspio_list_records", {
    description: "Query table or view records. Use caspio_list_schemas first when fields are unknown.",
    inputSchema: { resource: recordResource, objectId: id, ...queryFields },
    annotations: { readOnlyHint: true },
  }, ({ resource, objectId, ...query }) => call(client, "GET", `/v4/${resource}/${segment(objectId)}/records`, { query }));

  server.registerTool("caspio_get_record", {
    description: "Get one table or view record by PK_ID.",
    inputSchema: { resource: recordResource, objectId: id, recordPkId: z.union([z.string(), z.number().int()]), select: z.string().optional() },
    annotations: { readOnlyHint: true },
  }, ({ resource, objectId, recordPkId, select }) => call(client, "GET", `/v4/${resource}/${segment(objectId)}/records/${segment(String(recordPkId))}`, { query: { select } }));

  server.registerTool("caspio_create_records", {
    description: "Create one or multiple table/view records. Auto-generated, non-editable fields must be omitted.",
    inputSchema: { resource: recordResource, objectId: id, records: z.array(jsonObject).min(1).max(1000), echo: z.boolean().default(true) },
  }, ({ resource, objectId, records, echo }) => {
    const bulk = records.length > 1;
    return call(client, "POST", `/v4/${resource}/${segment(objectId)}/records${bulk ? "/bulk" : ""}`, { query: { echo }, body: bulk ? records : records[0] });
  });

  server.registerTool("caspio_update_record", {
    description: "Partially update one table or view record by PK_ID.",
    inputSchema: { resource: recordResource, objectId: id, recordPkId: z.union([z.string(), z.number().int()]), values: jsonObject, echo: z.boolean().default(true) },
  }, ({ resource, objectId, recordPkId, values, echo }) => call(client, "PATCH", `/v4/${resource}/${segment(objectId)}/records/${segment(String(recordPkId))}`, { query: { echo }, body: values }));

  server.registerTool("caspio_bulk_update_records", {
    description: "Update records matching a targeted condition. Preview with caspio_list_records using the identical where clause first.",
    inputSchema: { resource: recordResource, objectId: id, where: z.string().min(1), values: jsonObject, confirmed: z.boolean(), echo: z.boolean().default(true) },
    annotations: { destructiveHint: true },
  }, ({ resource, objectId, where, values, confirmed, echo }) => {
    assertTargetedWhere(where); assertConfirmed(confirmed, "Bulk record update");
    return call(client, "PATCH", `/v4/${resource}/${segment(objectId)}/records/bulk`, { query: { echo }, body: { where, recordValues: values } });
  });

  server.registerTool("caspio_delete_records", {
    description: "Delete one record by PK_ID or multiple records matching a targeted condition. Requires explicit confirmation.",
    inputSchema: {
      resource: recordResource, objectId: id,
      recordPkId: z.union([z.string(), z.number().int()]).optional(),
      where: z.string().optional().describe("Required when recordPkId is omitted; preview this filter before deletion"),
      confirmed: z.boolean(),
    }, annotations: { destructiveHint: true, idempotentHint: true },
  }, ({ resource, objectId, recordPkId, where, confirmed }) => {
    assertConfirmed(confirmed, "Record deletion");
    if (recordPkId !== undefined) return call(client, "DELETE", `/v4/${resource}/${segment(objectId)}/records/${segment(String(recordPkId))}`);
    assertTargetedWhere(where ?? "");
    return call(client, "DELETE", `/v4/${resource}/${segment(objectId)}/records/bulk`, { body: { where } });
  });

  registerAttachmentTools(server, client);
  registerBulkFieldTools(server, client);
}

function registerAttachmentTools(server: McpServer, client: CaspioClient): void {
  server.registerTool("caspio_download_record_attachment", {
    description: "Download a table/view attachment. Binary content is returned as base64.",
    inputSchema: { resource: recordResource, objectId: id, recordPkId: z.union([z.string(), z.number().int()]), fieldName },
    annotations: { readOnlyHint: true },
  }, ({ resource, objectId, recordPkId, fieldName }) => call(client, "GET", `/v4/${resource}/${segment(objectId)}/records/${segment(String(recordPkId))}/attachments/${segment(fieldName)}`));

  server.registerTool("caspio_upload_record_attachment", {
    description: "Upload or replace one table/view attachment from base64 content.",
    inputSchema: { resource: recordResource, objectId: id, recordPkId: z.union([z.string(), z.number().int()]), fieldName, filename: z.string().min(1), contentType: z.string().optional(), base64: z.string().min(1) },
  }, ({ resource, objectId, recordPkId, fieldName, filename, contentType, base64 }) => call(client, "PUT", `/v4/${resource}/${segment(objectId)}/records/${segment(String(recordPkId))}/attachments/${segment(fieldName)}`, { formFile: { bytes: Buffer.from(base64, "base64"), filename, contentType } }));

  server.registerTool("caspio_delete_record_attachment", {
    description: "Delete one table/view attachment. Requires explicit confirmation.",
    inputSchema: { resource: recordResource, objectId: id, recordPkId: z.union([z.string(), z.number().int()]), fieldName, confirmed: z.boolean() },
    annotations: { destructiveHint: true, idempotentHint: true },
  }, ({ resource, objectId, recordPkId, fieldName, confirmed }) => {
    assertConfirmed(confirmed, "Attachment deletion");
    return call(client, "DELETE", `/v4/${resource}/${segment(objectId)}/records/${segment(String(recordPkId))}/attachments/${segment(fieldName)}`);
  });
}

function registerBulkFieldTools(server: McpServer, client: CaspioClient): void {
  server.registerTool("caspio_bulk_attachment_operation", {
    description: "Get metadata, rename, delete, or upload attachments across table/view records. Mutations require a targeted filter and confirmation.",
    inputSchema: {
      operation: z.enum(["metadata", "rename", "delete", "upload"]), resource: recordResource, objectId: id,
      fieldName: fieldName.optional(), where: z.string().optional(), newFileName: z.string().optional(), confirmed: z.boolean().optional(),
      items: z.array(z.object({ fieldName, recordPkId: z.string().min(1), filename: z.string().min(1), contentType: z.string().optional(), base64: z.string().min(1) })).max(1000).optional(),
    },
  }, ({ operation, resource, objectId, fieldName: field, where, newFileName, confirmed, items }) => {
    if (operation === "upload") {
      if (!items?.length) throw new Error("items are required for bulk attachment upload.");
      assertConfirmed(confirmed, "Bulk attachment upload");
      return call(client, "POST", `/v4/${resource}/${segment(objectId)}/records/bulk/attachments`, { formItems: items.map((item) => ({ ...item, bytes: Buffer.from(item.base64, "base64") })) });
    }
    if (!field) throw new Error("fieldName is required for this bulk attachment operation.");
    assertTargetedWhere(where ?? "");
    const path = `/v4/${resource}/${segment(objectId)}/records/bulk/attachments/${segment(field)}${operation === "delete" ? "" : "/fileInfo"}`;
    if (operation === "metadata") return call(client, "GET", path, { query: { Where: where } });
    assertConfirmed(confirmed, `Bulk attachment ${operation}`);
    if (operation === "rename") {
      if (!newFileName) throw new Error("newFileName is required for rename.");
      return call(client, "PATCH", path, { query: { Where: where, echo: true }, body: { fileName: newFileName } });
    }
    return call(client, "DELETE", path, { query: { Where: where } });
  });

  server.registerTool("caspio_bulk_password_field_operation", {
    description: "Set or reset a table password field for records matching a targeted condition. Requires confirmation.",
    inputSchema: { operation: z.enum(["set", "reset"]), tableId: id, fieldName, where: z.string().min(1), value: z.string().optional(), confirmed: z.boolean() },
    annotations: { destructiveHint: true },
  }, ({ operation, tableId, fieldName, where, value, confirmed }) => {
    assertTargetedWhere(where); assertConfirmed(confirmed, `Bulk password ${operation}`);
    const path = `/v4/tables/${segment(tableId)}/records/bulk/passwordFields/${segment(fieldName)}`;
    return call(client, operation === "set" ? "PATCH" : "DELETE", path, { query: { Where: where }, body: operation === "set" ? { value } : undefined });
  });
}
