import { describe, expect, it } from "vitest";
import { assertConfirmed, assertTargetedWhere } from "./safety.js";

describe("mutation safety", () => {
  it.each(["", "1=1", " TRUE ", "PK_ID > 0", "PK_ID IS NOT NULL"])("blocks broad filter %j", (where) => {
    expect(() => assertTargetedWhere(where)).toThrow();
  });

  it("allows targeted filters", () => {
    expect(() => assertTargetedWhere("Status=N'Inactive' AND UpdatedOn<'2025-01-01'")).not.toThrow();
  });

  it("requires explicit confirmation", () => {
    expect(() => assertConfirmed(false, "Delete")).toThrow();
    expect(() => assertConfirmed(true, "Delete")).not.toThrow();
  });
});
