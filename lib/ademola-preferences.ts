import AsyncStorage from "@react-native-async-storage/async-storage";

import { DEFAULT_VOICE_ID } from "./ademola";
import type { StorageMode } from "./storage-policy";

export type { StorageMode } from "./storage-policy";

const PREFERENCES_KEY = "ademola.preferences.v1";

export type AdemolaPreferences = {
  activeVoiceId: string;
  fallbackVoiceId: string;
  wakePhrase: string;
  privacyMode: boolean;
  reducedMotion: boolean;
  storageMode: StorageMode;
  automaticFileSave: boolean;
  cloudSync: boolean;
};

export const DEFAULT_PREFERENCES: AdemolaPreferences = {
  activeVoiceId: DEFAULT_VOICE_ID,
  fallbackVoiceId: "pywu1SUjrxSM1ddFHhM7",
  wakePhrase: "Ademola",
  privacyMode: false,
  reducedMotion: false,
  storageMode: "device_cloud",
  automaticFileSave: false,
  cloudSync: true,
};

function normalizePreferences(value: unknown): AdemolaPreferences {
  if (!value || typeof value !== "object") return DEFAULT_PREFERENCES;
  const candidate = value as Partial<AdemolaPreferences>;
  const storageMode = candidate.storageMode === "device" || candidate.storageMode === "cloud" || candidate.storageMode === "device_cloud"
    ? candidate.storageMode
    : DEFAULT_PREFERENCES.storageMode;
  return {
    ...DEFAULT_PREFERENCES,
    activeVoiceId: typeof candidate.activeVoiceId === "string" ? candidate.activeVoiceId : DEFAULT_PREFERENCES.activeVoiceId,
    fallbackVoiceId: typeof candidate.fallbackVoiceId === "string" ? candidate.fallbackVoiceId : DEFAULT_PREFERENCES.fallbackVoiceId,
    wakePhrase: typeof candidate.wakePhrase === "string" ? candidate.wakePhrase : DEFAULT_PREFERENCES.wakePhrase,
    privacyMode: typeof candidate.privacyMode === "boolean" ? candidate.privacyMode : DEFAULT_PREFERENCES.privacyMode,
    reducedMotion: typeof candidate.reducedMotion === "boolean" ? candidate.reducedMotion : DEFAULT_PREFERENCES.reducedMotion,
    storageMode,
    automaticFileSave: typeof candidate.automaticFileSave === "boolean" ? candidate.automaticFileSave : DEFAULT_PREFERENCES.automaticFileSave,
    cloudSync: typeof candidate.cloudSync === "boolean" ? candidate.cloudSync : DEFAULT_PREFERENCES.cloudSync,
  };
}

export async function loadAdemolaPreferences(): Promise<AdemolaPreferences> {
  const raw = await AsyncStorage.getItem(PREFERENCES_KEY);
  if (!raw) return DEFAULT_PREFERENCES;

  try {
    const parsed = JSON.parse(raw) as unknown;
    return normalizePreferences(parsed);
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export async function saveAdemolaPreferences(next: AdemolaPreferences) {
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
}

export function selectVoice(
  current: AdemolaPreferences,
  voiceId: string,
): AdemolaPreferences {
  if (voiceId === current.activeVoiceId) return current;
  return {
    ...current,
    activeVoiceId: voiceId,
    fallbackVoiceId: current.activeVoiceId,
  };
}
