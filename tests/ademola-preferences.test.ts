import { describe, expect, it } from "vitest";

import { DEFAULT_PREFERENCES, selectVoice } from "../lib/ademola-preferences";

describe("Ademola voice preferences", () => {
  it("promotes a selected alternate voice and retains the former active voice as fallback", () => {
    const next = selectVoice(DEFAULT_PREFERENCES, "pywu1SUjrxSM1ddFHhM7");

    expect(next.activeVoiceId).toBe("pywu1SUjrxSM1ddFHhM7");
    expect(next.fallbackVoiceId).toBe(DEFAULT_PREFERENCES.activeVoiceId);
  });

  it("does not mutate preferences when the selected voice is already active", () => {
    const next = selectVoice(DEFAULT_PREFERENCES, DEFAULT_PREFERENCES.activeVoiceId);
    expect(next).toBe(DEFAULT_PREFERENCES);
  });
});
