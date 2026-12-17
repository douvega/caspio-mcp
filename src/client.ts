import type { CaspioConfig } from "./config.js";

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  formFile?: { bytes: Uint8Array; filename: string; contentType?: string };
  formItems?: Array<{ fieldName: string; recordPkId: string; bytes: Uint8Array; filename: string; contentType?: string }>;
}

export interface CaspioResponse {
  status: number;
  headers: Record<string, string>;
  data: unknown;
}

interface TokenState { accessToken: string; expiresAt: number }

export class CaspioClient {
  private token?: TokenState;

  constructor(private readonly config: CaspioConfig, private readonly fetcher: typeof fetch = fetch) {}

  get host(): string { return this.config.integrationHost; }

  private async accessToken(): Promise<string> {
    if (this.token && Date.now() < this.token.expiresAt - 60_000) return this.token.accessToken;

    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
    });
    const response = await this.fetcher(this.config.tokenUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });
    const payload = await response.json() as { access_token?: string; expires_in?: number; error?: string };
    if (!response.ok || !payload.access_token) {
      throw new Error(`Caspio OAuth failed (${response.status}): ${payload.error ?? "No access token returned"}`);
    }
    this.token = {
      accessToken: payload.access_token,
      expiresAt: Date.now() + Math.max(1, payload.expires_in ?? 3600) * 1000,
    };
    return this.token.accessToken;
  }

  async request(method: string, path: string, options: RequestOptions = {}): Promise<CaspioResponse> {
    if (!path.startsWith("/v4/" ) && path !== "/v4") throw new Error("Only Caspio REST API v4 paths are allowed.");
    const url = new URL(`${this.config.apiBaseUrl}${path}`);
    for (const [key, value] of Object.entries(options.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    const headers = new Headers({ authorization: `Bearer ${await this.accessToken()}` });
    let body: BodyInit | undefined;
    if (options.formItems) {
      const form = new FormData();
      options.formItems.forEach((item, index) => {
        form.set(`items[${index}].fieldName`, item.fieldName);
        form.set(`items[${index}].recordPkId`, item.recordPkId);
        form.set(`items[${index}].file`, new Blob([Uint8Array.from(item.bytes).buffer], { type: item.contentType ?? "application/octet-stream" }), item.filename);
      });
      body = form;
    } else if (options.formFile) {
      const form = new FormData();
      const fileBuffer = Uint8Array.from(options.formFile.bytes).buffer;
      const blob = new Blob([fileBuffer], { type: options.formFile.contentType ?? "application/octet-stream" });
      form.set("File", blob, options.formFile.filename);
      body = form;
    } else if (options.body !== undefined) {
      headers.set("content-type", "application/json");
      body = JSON.stringify(options.body);
    }

    const response = await this.fetcher(url, { method, headers, body });
    const responseHeaders = Object.fromEntries(response.headers.entries());
    const contentType = response.headers.get("content-type") ?? "";
    let data: unknown;
    if (response.status === 204) data = null;
    else if (contentType.includes("json")) data = await response.json();
    else {
      const bytes = new Uint8Array(await response.arrayBuffer());
      data = { encoding: "base64", contentType, content: Buffer.from(bytes).toString("base64") };
    }

    if (!response.ok) {
      const detail = typeof data === "object" ? JSON.stringify(data) : String(data);
      throw new Error(`Caspio API request failed (${response.status} ${method} ${path}): ${detail}`);
    }
    return { status: response.status, headers: responseHeaders, data };
  }
}
