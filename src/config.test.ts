import { describe, expect, it } from "vitest";
import { loadConfig, normalizeIntegrationHost } from "./config.js";

describe("Caspio configuration", () => {
  it("accepts the hostname shown by the Caspio integration interface", () => {
    expect(normalizeIntegrationHost("abc12345.caspio.com")).toBe("abc12345.caspio.com");
  });

  it("normalizes an HTTPS hostname", () => {
    expect(normalizeIntegrationHost("https://ABC12345.caspio.com/")).toBe("abc12345.caspio.com");
  });

  it("rejects non-Caspio hosts and API paths", () => {
    expect(() => normalizeIntegrationHost("example.com")).toThrow();
    expect(() => normalizeIntegrationHost("https://a.caspio.com/integrations/rest")).toThrow();
  });

  it("derives tenant-specific endpoints without embedding an account", () => {
    const config = loadConfig({ CASPIO_INTEGRATION_URL: "tenant.caspio.com", CASPIO_CLIENT_ID: "id", CASPIO_CLIENT_SECRET: "secret" });
    expect(config.apiBaseUrl).toBe("https://tenant.caspio.com/integrations/rest");
    expect(config.tokenUrl).toBe("https://tenant.caspio.com/oauth/token");
    expect(config.tablePrefix).toBe("");
  });

  it("preserves the exact configured table prefix", () => {
    const config = loadConfig({ CASPIO_INTEGRATION_URL: "tenant.caspio.com", CASPIO_CLIENT_ID: "id", CASPIO_CLIENT_SECRET: "secret", CASPIO_TABLE_PREFIX: "prefix_" });
    expect(config.tablePrefix).toBe("prefix_");
  });

  it("rejects unsafe table prefixes", () => {
    expect(() => loadConfig({ CASPIO_INTEGRATION_URL: "tenant.caspio.com", CASPIO_CLIENT_ID: "id", CASPIO_CLIENT_SECRET: "secret", CASPIO_TABLE_PREFIX: "bad-prefix" })).toThrow("CASPIO_TABLE_PREFIX");
  });
});
