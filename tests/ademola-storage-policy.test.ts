import { describe, expect, it } from "vitest";

import { keepsCloudCopy, keepsDeviceCopy, storageModeLabel } from "../lib/storage-policy";

describe("Ademola storage policy", () => {
  it("keeps only a private device copy in device-only mode", () => {
    expect(keepsDeviceCopy("device")).toBe(true);
    expect(keepsCloudCopy("device")).toBe(false);
  });

  it("keeps both destinations in device-plus-cloud mode", () => {
    expect(keepsDeviceCopy("device_cloud")).toBe(true);
    expect(keepsCloudCopy("device_cloud")).toBe(true);
    expect(storageModeLabel("device_cloud")).toBe("Device + Cloud");
  });
});
