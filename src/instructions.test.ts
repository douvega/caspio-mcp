import { describe, expect, it } from "vitest";
import { buildServerInstructions } from "./instructions.js";

const baseConfig = {
  integrationHost: "tenant.caspio.com",
  clientId: "id",
  clientSecret: "secret",
  apiBaseUrl: "https://tenant.caspio.com/integrations/rest",
  tokenUrl: "https://tenant.caspio.com/oauth/token",
  tablePrefix: "",
};

describe("MCP server instructions", () => {
  it("states universal Caspio structural constraints", () => {
    const instructions = buildServerInstructions(baseConfig);
    expect(instructions).toContain("system primary key PK_ID");
    expect(instructions).toContain("cannot create or modify views");
    expect(instructions).toContain("caspio-architect");
  });

  it("reports the exact configured prefix", () => {
    expect(buildServerInstructions({ ...baseConfig, tablePrefix: "ct_" })).toContain('literal prefix "ct_"');
  });
});
