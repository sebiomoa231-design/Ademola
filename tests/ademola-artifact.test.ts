import { describe, expect, it } from "vitest";

import { sanitizeArtifactName } from "../lib/ademola";

describe("Ademola artifact naming", () => {
  it("produces an owner-safe storage filename", () => {
    expect(sanitizeArtifactName("My launch plan (final).pdf")).toBe("My-launch-plan-final-.pdf");
  });

  it("falls back to a stable filename when the source contains no safe characters", () => {
    expect(sanitizeArtifactName("////")).toBe("untitled-file");
  });
});
