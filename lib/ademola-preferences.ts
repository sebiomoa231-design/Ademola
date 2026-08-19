import AsyncStorage from "@react-native-async-storage/async-storage";

import { DEFAULT_VOICE_ID } from "./ademola";

const PREFERENCES_KEY = "ademola.preferences.v1";

export type AdemolaPreferences = {
  activeVoiceId: string;
  fallbackVoiceId: string;
  wakePhrase: string;
  privacyMode: boolean;
  reducedMotion: boolean;
};

export const DEFAULT_PREFERENCES: AdemolaPreferences = {
  activeVoiceId: DEFAULT_VOICE_ID,
  fallbackVoiceId: "pywu1SUjrxSM1ddFHhM7",
  wakePhrase: "Ademola",
  privacyMode: false,
  reducedMotion: false,
};

function isPreferences(value: unknown): value is AdemolaPreferences {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AdemolaPreferences>;
  return (
    typeof candidate.activeVoiceId === "string" &&
    typeof candidate.fallbackVoiceId === "string" &&
    typeof candidate.wakePhrase === "string" &&
    typeof candidate.privacyMode === "boolean" &&
    typeof candidate.reducedMotion === "boolean"
  );
}

export async function loadAdemolaPreferences(): Promise<AdemolaPreferences> {
  const raw = await AsyncStorage.getItem(PREFERENCES_KEY);
  if (!raw) return DEFAULT_PREFERENCES;

  try {
    const parsed = JSON.parse(raw) as unknown;
    return isPreferences(parsed) ? parsed : DEFAULT_PREFERENCES;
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
