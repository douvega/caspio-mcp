import type { CaspioConfig } from "./config.js";

export function buildServerInstructions(config: CaspioConfig): string {
  const prefixRule = config.tablePrefix
    ? `New table names must begin with the configured literal prefix "${config.tablePrefix}". Lookup tables conventionally add "lu_" after it.`
    : "No table prefix is configured. New ordinary table names start directly with their name; lookup tables conventionally start with \"lu_\".";

  return [
    "Use Caspio REST API v4 as the authoritative contract. Discover schemas before operating on unfamiliar objects. Every Caspio table automatically includes the non-editable system primary key PK_ID; project GUID or AUTONUMBER identity fields do not replace it. Every new table and field requires a specific description. Caspio v4 cannot create or modify views, create or modify relationships, or associate a table with a Bridge application; tell the user those steps must be completed manually in the Caspio control panel.",
    prefixRule,
    "Caspio API-profile permissions are the authoritative access boundary. Preview targeted records before bulk mutations and never claim a manual-only operation was completed.",
    "For schema architecture or seed design, load the project skill named caspio-architect when the client makes it available. If that skill is absent, continue with the v4 contract and configured prefix without inventing project-specific conventions.",
  ].join(" ");
}
