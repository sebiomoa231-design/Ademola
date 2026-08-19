import { Directory, File, Paths } from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { sanitizeArtifactName } from "@/lib/ademola";
import type { StorageMode } from "@/lib/ademola-preferences";
import { keepsCloudCopy, keepsDeviceCopy, storageModeLabel } from "@/lib/storage-policy";

export { keepsCloudCopy, keepsDeviceCopy, storageModeLabel } from "@/lib/storage-policy";

export type LocalArtifactInput = {
  name: string;
  uri: string;
  mimeType?: string | null;
};

export type DeviceSaveResult = {
  localUri: string;
  mediaLibrarySaved: boolean;
};

export type LocalArtifactRecord = {
  id: string;
  title: string;
  localUri: string;
  mimeType: string | null;
  createdAt: string;
  mediaLibrarySaved: boolean;
};

const LOCAL_ARTIFACT_INDEX_KEY = "ademola.local-artifacts.v1";

export async function saveToAdemolaDeviceVault(input: LocalArtifactInput): Promise<DeviceSaveResult> {
  if (Platform.OS === "web") throw new Error("Device-only saving requires an Android or iOS build.");
  const source = new File(input as never);
  const directory = new Directory(Paths.document, "ademola");
  directory.create({ idempotent: true, intermediates: true });
  const destination = new File(directory, `${Date.now()}-${sanitizeArtifactName(input.name)}`);
  source.copy(destination);

  const mediaType = input.mimeType ?? "";
  const shouldSaveToGallery = mediaType.startsWith("image/") || mediaType.startsWith("video/");
  if (!shouldSaveToGallery) return { localUri: destination.uri, mediaLibrarySaved: false };

  const permission = await MediaLibrary.getPermissionsAsync(false, ["photo", "video"]);
  if (!permission.granted) {
    return { localUri: destination.uri, mediaLibrarySaved: false };
  }
  await MediaLibrary.saveToLibraryAsync(destination.uri);
  return { localUri: destination.uri, mediaLibrarySaved: true };
}

export async function listLocalAdemolaArtifacts(): Promise<LocalArtifactRecord[]> {
  const raw = await AsyncStorage.getItem(LOCAL_ARTIFACT_INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is LocalArtifactRecord => (
      Boolean(item) && typeof item === "object" && typeof (item as LocalArtifactRecord).id === "string" && typeof (item as LocalArtifactRecord).localUri === "string"
    ));
  } catch {
    return [];
  }
}

export async function addLocalAdemolaArtifact(input: LocalArtifactInput): Promise<LocalArtifactRecord> {
  const saved = await saveToAdemolaDeviceVault(input);
  const next: LocalArtifactRecord = {
    id: `device-${Date.now()}`,
    title: input.name,
    localUri: saved.localUri,
    mimeType: input.mimeType ?? null,
    createdAt: new Date().toISOString(),
    mediaLibrarySaved: saved.mediaLibrarySaved,
  };
  const existing = await listLocalAdemolaArtifacts();
  await AsyncStorage.setItem(LOCAL_ARTIFACT_INDEX_KEY, JSON.stringify([next, ...existing].slice(0, 100)));
  return next;
}
