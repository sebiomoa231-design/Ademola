import { describe, expect, it } from "vitest";

import { interpretAdemolaCommand } from "../lib/ademola-intents";

describe("Ademola command intent routing", () => {
  it("distinguishes a memory request from a file operation", () => {
    expect(interpretAdemolaCommand("Ademola, remember this project logo").kind).toBe("memory");
  });

  it("routes a phone-and-backup request to hybrid storage", () => {
    expect(interpretAdemolaCommand("Save this on my phone and back it up").kind).toBe("hybrid_file");
  });

  it("routes cross-device requests to cloud storage", () => {
    expect(interpretAdemolaCommand("Save this so I can access it on my laptop").kind).toBe("cloud_file");
  });
});
