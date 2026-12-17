import { describe, expect, it } from "vitest";
import { assertFieldDefinition, assertTableDefinition } from "./schema-policy.js";

const validTable = {
  name: "prefix_users",
  description: "Stores application users for authentication workflows.",
  fields: [{ name: "email", dataType: "TEXT255", description: "Email used to identify the user." }],
};

describe("schema policy", () => {
  it("accepts a described v4 table with the configured prefix", () => {
    expect(() => assertTableDefinition(validTable, "prefix_")).not.toThrow();
  });

  it("allows direct table names when the prefix is empty", () => {
    expect(() => assertTableDefinition({ ...validTable, name: "users" }, "")).not.toThrow();
  });

  it("allows a described table with no initial custom fields", () => {
    expect(() => assertTableDefinition({ name: "users", description: "Stores application users." }, "")).not.toThrow();
  });

  it("enforces the exact literal prefix", () => {
    expect(() => assertTableDefinition({ ...validTable, name: "users" }, "prefix_")).toThrow("prefix_");
  });

  it("requires table and field descriptions", () => {
    expect(() => assertTableDefinition({ ...validTable, description: "" }, "prefix_")).toThrow("description");
    expect(() => assertFieldDefinition({ name: "status", description: "" })).toThrow("description");
  });

  it("requires v4 camelCase properties", () => {
    expect(() => assertTableDefinition({ Name: "prefix_users", Description: "Legacy", Fields: [] }, "prefix_")).toThrow("camelCase");
  });
});
