import { z } from "zod";
import type { CaspioClient } from "../client.js";
import { toolResult } from "../tool-result.js";

export const id = z.string().min(1).describe("Caspio object identifier");
export const fieldName = z.string().min(1).describe("Exact Caspio field Name, not its display Label");
export const jsonObject = z.record(z.string(), z.unknown());
export const queryFields = {
  select: z.string().optional().describe("Fields or supported T-SQL SELECT expression"),
  where: z.string().optional().describe("T-SQL condition without the WHERE keyword"),
  orderBy: z.string().optional(),
  groupBy: z.string().optional(),
  limit: z.number().int().min(1).max(1000).optional(),
  pageNumber: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(1000).optional(),
};

export function segment(value: string): string { return encodeURIComponent(value); }

export async function call(client: CaspioClient, method: string, path: string, options = {}) {
  return toolResult(await client.request(method, path, options));
}
