import { describe, expect, it, vi } from "vitest";
import { CaspioClient } from "./client.js";

const config = {
  integrationHost: "tenant.caspio.com", clientId: "client", clientSecret: "secret",
  apiBaseUrl: "https://tenant.caspio.com/integrations/rest", tokenUrl: "https://tenant.caspio.com/oauth/token",
  tablePrefix: "",
};

describe("CaspioClient", () => {
  it("obtains and reuses an OAuth token", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "token", expires_in: 3600 }), { status: 200, headers: { "content-type": "application/json" } }))
      .mockImplementation(async () => new Response(JSON.stringify({ data: [] }), { status: 200, headers: { "content-type": "application/json" } }));
    const client = new CaspioClient(config, fetcher);
    await client.request("GET", "/v4/tables");
    await client.request("GET", "/v4/views");
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(fetcher.mock.calls[1][1].headers.get("authorization")).toBe("Bearer token");
  });

  it("rejects paths outside v4", async () => {
    const client = new CaspioClient(config, vi.fn());
    await expect(client.request("GET", "/v3/tables")).rejects.toThrow("Only Caspio REST API v4");
  });
});
