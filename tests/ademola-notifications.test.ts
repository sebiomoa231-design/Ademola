import { describe, expect, it } from "vitest";

import { notificationCapabilityLabel } from "../lib/ademola-notification-policy";

describe("Ademola notification capability copy", () => {
  it("does not claim that notifications are available until Android grants permission", () => {
    expect(notificationCapabilityLabel(false)).toBe("Notifications require Android permission");
  });

  it("reports availability only after permission is granted", () => {
    expect(notificationCapabilityLabel(true)).toBe("Notifications available");
  });
});
