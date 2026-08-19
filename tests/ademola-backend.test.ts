import { describe, expect, it } from "vitest";

import { resolveAdemolaBackendRoute } from "../lib/ademola-backend-contract";

describe("Ademola backend routing", () => {
  it("does not expose a callable cloud route before a public backend origin is configured", () => {
    expect(resolveAdemolaBackendRoute("", "chat")).toBeNull();
  });
});
