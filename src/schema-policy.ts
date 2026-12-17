export interface V4FieldDefinition {
  name?: unknown;
  description?: unknown;
  [key: string]: unknown;
}

export interface V4TableDefinition {
  name?: unknown;
  description?: unknown;
  fields?: unknown;
  [key: string]: unknown;
}

function requireDescription(value: unknown, subject: string): void {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${subject} requires a specific, non-empty description.`);
  }
}

export function assertTableDefinition(table: V4TableDefinition, tablePrefix: string): void {
  if (typeof table.name !== "string" || !table.name.trim()) {
    throw new Error("Table creation requires the v4 camelCase property name.");
  }
  if (tablePrefix && !table.name.startsWith(tablePrefix)) {
    throw new Error(`Table name must start with the configured prefix "${tablePrefix}".`);
  }
  requireDescription(table.description, "Table creation");
  if (table.fields !== undefined && !Array.isArray(table.fields)) {
    throw new Error("The v4 fields property must be an array when provided.");
  }
  (table.fields ?? []).forEach((field, index) => {
    if (typeof field !== "object" || field === null) throw new Error(`Field ${index + 1} must be an object.`);
    assertFieldDefinition(field as V4FieldDefinition, `Field ${index + 1}`);
  });
}

export function assertFieldDefinition(field: V4FieldDefinition, subject = "Field creation"): void {
  if (typeof field.name !== "string" || !field.name.trim()) {
    throw new Error(`${subject} requires the v4 camelCase property name.`);
  }
  requireDescription(field.description, subject);
}
