import type { CaspioResponse } from "./client.js";

export function toolResult(response: CaspioResponse) {
  const result = {
    status: response.status,
    data: response.data,
    rateLimit: {
      limit: response.headers["x-ratelimit-limit"],
      window: response.headers["x-ratelimit-window"],
    },
  };
  return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
}

export const jsonValue = {} as Record<string, never>;
