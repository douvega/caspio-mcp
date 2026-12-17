import { z } from "zod";

export interface CaspioConfig {
  integrationHost: string;
  clientId: string;
  clientSecret: string;
  apiBaseUrl: string;
  tokenUrl: string;
  tablePrefix: string;
}

const hostnamePattern = /^(?=.{1,253}$)(?!-)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+caspio\.com$/i;

export function normalizeIntegrationHost(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("CASPIO_INTEGRATION_URL is required.");

  let host = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" || (url.pathname !== "/" && url.pathname !== "")) {
      throw new Error("CASPIO_INTEGRATION_URL must be a Caspio hostname, not an API path.");
    }
    host = url.hostname;
  }

  host = host.replace(/\/$/, "").toLowerCase();
  if (!hostnamePattern.test(host)) {
    throw new Error('CASPIO_INTEGRATION_URL must be a Caspio hostname such as "xxxxx.caspio.com".');
  }
  return host;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): CaspioConfig {
  const parsed = z.object({
    CASPIO_INTEGRATION_URL: z.string().min(1),
    CASPIO_CLIENT_ID: z.string().min(1),
    CASPIO_CLIENT_SECRET: z.string().min(1),
    CASPIO_TABLE_PREFIX: z.string().optional().default(""),
  }).safeParse(env);

  if (!parsed.success) {
    const missing = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Missing or invalid Caspio configuration: ${missing}`);
  }

  const integrationHost = normalizeIntegrationHost(parsed.data.CASPIO_INTEGRATION_URL);
  const tablePrefix = parsed.data.CASPIO_TABLE_PREFIX.trim();
  if (tablePrefix && !/^[A-Za-z][A-Za-z0-9_]*$/.test(tablePrefix)) {
    throw new Error("CASPIO_TABLE_PREFIX must be empty or contain only letters, numbers, and underscores, starting with a letter.");
  }
  return {
    integrationHost,
    clientId: parsed.data.CASPIO_CLIENT_ID,
    clientSecret: parsed.data.CASPIO_CLIENT_SECRET,
    apiBaseUrl: `https://${integrationHost}/integrations/rest`,
    tokenUrl: `https://${integrationHost}/oauth/token`,
    tablePrefix,
  };
}
