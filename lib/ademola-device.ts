import { Camera } from "expo-camera";
import * as Clipboard from "expo-clipboard";
import * as MediaLibrary from "expo-media-library";
import * as Notifications from "expo-notifications";
import * as Sharing from "expo-sharing";
import { Linking, Platform } from "react-native";

export type DeviceAccessId = "media" | "files" | "camera" | "microphone" | "notifications";
export type DeviceAccessState = "granted" | "denied" | "unavailable" | "on_demand";

export type DeviceAccessItem = {
  id: DeviceAccessId;
  title: string;
  detail: string;
  state: DeviceAccessState;
  canAskAgain: boolean;
};

function mapPermission(result: { granted: boolean; canAskAgain: boolean }): Pick<DeviceAccessItem, "state" | "canAskAgain"> {
  return result.granted
    ? { state: "granted", canAskAgain: result.canAskAgain }
    : { state: "denied", canAskAgain: result.canAskAgain };
}

export async function getDeviceAccess(): Promise<DeviceAccessItem[]> {
  if (Platform.OS === "web") {
    return [
      { id: "media", title: "Photos & Videos", detail: "Available in Android builds only.", state: "unavailable", canAskAgain: false },
      { id: "files", title: "Files & Documents", detail: "Use the Android picker when importing or exporting.", state: "on_demand", canAskAgain: true },
      { id: "camera", title: "Camera", detail: "Available in Android builds only.", state: "unavailable", canAskAgain: false },
      { id: "microphone", title: "Microphone", detail: "Available in Android builds only.", state: "unavailable", canAskAgain: false },
      { id: "notifications", title: "Notifications", detail: "Available in Android builds only.", state: "unavailable", canAskAgain: false },
    ];
  }

  const [media, camera, microphone, notifications] = await Promise.all([
    MediaLibrary.getPermissionsAsync(false, ["photo", "video"]),
    Camera.getCameraPermissionsAsync(),
    Camera.getMicrophonePermissionsAsync(),
    Notifications.getPermissionsAsync(),
  ]);

  return [
    { id: "media", title: "Photos & Videos", detail: "Access and save photos or videos in your device media library.", ...mapPermission(media) },
    { id: "files", title: "Files & Documents", detail: "Android presents a picker each time you import or export a document.", state: "on_demand", canAskAgain: true },
    { id: "camera", title: "Camera", detail: "Capture photos, scan documents, or record approved media.", ...mapPermission(camera) },
    { id: "microphone", title: "Microphone", detail: "Voice input, recordings, and the future hands-free wake-word service.", ...mapPermission(microphone) },
    { id: "notifications", title: "Notifications", detail: "Show task, save, generation, and approval updates.", ...mapPermission(notifications) },
  ];
}

export async function requestDeviceAccess(id: DeviceAccessId): Promise<DeviceAccessItem | null> {
  if (Platform.OS === "web" || id === "files") return null;
  if (id === "media") await MediaLibrary.requestPermissionsAsync(false, ["photo", "video"]);
  if (id === "camera") await Camera.requestCameraPermissionsAsync();
  if (id === "microphone") await Camera.requestMicrophonePermissionsAsync();
  if (id === "notifications") {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("ademola", {
        name: "Ademola operations",
        importance: Notifications.AndroidImportance.DEFAULT,
        lightColor: "#28E7FF",
      });
    }
    await Notifications.requestPermissionsAsync();
  }
  const refreshed = await getDeviceAccess();
  return refreshed.find((item) => item.id === id) ?? null;
}

export async function openDeviceSettings() {
  await Linking.openSettings();
}

export async function copyToDeviceClipboard(value: string) {
  await Clipboard.setStringAsync(value);
}

export async function shareLocalFile(uri: string, mimeType?: string | null) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing is unavailable on this device.");
  await Sharing.shareAsync(uri, { dialogTitle: "Share from Ademola", mimeType: mimeType ?? undefined });
}
