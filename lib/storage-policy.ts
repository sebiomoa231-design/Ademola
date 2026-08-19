export type StorageMode = "device" | "cloud" | "device_cloud";

export function storageModeLabel(mode: StorageMode) {
  if (mode === "device") return "Device only";
  if (mode === "cloud") return "Cloud only";
  return "Device + Cloud";
}

export function keepsDeviceCopy(mode: StorageMode) {
  return mode === "device" || mode === "device_cloud";
}

export function keepsCloudCopy(mode: StorageMode) {
  return mode === "cloud" || mode === "device_cloud";
}
