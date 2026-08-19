import { useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";

import { addLocalAdemolaArtifact, keepsCloudCopy, keepsDeviceCopy } from "@/lib/ademola-storage";
import { loadAdemolaPreferences } from "@/lib/ademola-preferences";
import { uploadAdemolaArtifact } from "@/lib/ademola-sync";
import { haptic } from "@/lib/haptics";

export default function CaptureScreen() {
  const router = useRouter();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("Capture an image. Ademola will use your selected storage policy.");

  const capture = async () => {
    if (!cameraRef.current || saving) return;
    setSaving(true);
    setMessage("Capturing image…");
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.86, exif: false, base64: false });
      if (!photo?.uri) throw new Error("The camera did not return an image.");
      const preferences = await loadAdemolaPreferences();
      const name = `ademola-capture-${Date.now()}.jpg`;
      const asset = { name, uri: photo.uri, mimeType: "image/jpeg" };
      const destinations: string[] = [];
      if (keepsDeviceCopy(preferences.storageMode)) {
        const local = await addLocalAdemolaArtifact(asset);
        destinations.push(local.mediaLibrarySaved ? "device vault and media library" : "private device vault");
      }
      if (keepsCloudCopy(preferences.storageMode) && preferences.cloudSync) {
        await uploadAdemolaArtifact(asset);
        destinations.push("private cloud library");
      }
      if (keepsCloudCopy(preferences.storageMode) && !preferences.cloudSync) destinations.push("cloud copy skipped because Cloud synchronization is off");
      setMessage(`Saved to ${destinations.join(" and ")}.`);
      haptic.success();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to capture and save the image.");
      haptic.medium();
    } finally {
      setSaving(false);
    }
  };

  if (!permission) return <View style={styles.loading}><ActivityIndicator color="#28E7FF" /></View>;
  if (!permission.granted) {
    return <View style={styles.permissionScreen}><Text style={styles.eyebrow}>ADEMOLA / CAMERA</Text><Text style={styles.title}>Camera permission required</Text><Text style={styles.copy}>Android controls camera access. Grant permission only if you want to capture a photo for your Ademola workspace or library.</Text><Pressable onPress={requestPermission} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}><Text style={styles.primaryText}>GRANT CAMERA ACCESS</Text></Pressable><Pressable onPress={() => router.back()} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}><Text style={styles.secondaryText}>GO BACK</Text></Pressable></View>;
  }

  return <View style={styles.screen}>
    <CameraView ref={cameraRef} style={styles.camera} facing="back">
      <View style={styles.overlay}>
        <View style={styles.topBar}><Pressable onPress={() => router.back()} style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}><Text style={styles.closeText}>CLOSE</Text></Pressable><View style={styles.liveBadge}><View style={styles.liveDot} /><Text style={styles.liveText}>CAMERA LIVE</Text></View></View>
        <View style={styles.bottomPanel}><Text style={styles.message}>{message}</Text><Pressable onPress={() => void capture()} disabled={saving} style={({ pressed }) => [styles.shutter, saving && styles.shutterDisabled, pressed && styles.pressed]}>{saving ? <ActivityIndicator color="#061016" /> : <View style={styles.shutterInner} />}</Pressable><Text style={styles.hint}>The capture follows your Storage Policy setting.</Text></View>
      </View>
    </CameraView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#05080C" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#070A0F" },
  permissionScreen: { flex: 1, padding: 26, justifyContent: "center", backgroundColor: "#070A0F" },
  eyebrow: { color: "#28E7FF", fontSize: 10, fontWeight: "900", letterSpacing: 1.8 },
  title: { color: "#EAF7FF", fontSize: 30, fontWeight: "800", letterSpacing: -1, marginTop: 12 },
  copy: { color: "#9FB3C8", fontSize: 14, lineHeight: 21, marginTop: 12, marginBottom: 22 },
  primaryButton: { minHeight: 50, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: "#28E7FF" },
  primaryText: { color: "#061016", fontSize: 10, fontWeight: "900", letterSpacing: 0.9 },
  secondaryButton: { minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 14, borderColor: "#304762", borderWidth: 1, marginTop: 10 },
  secondaryText: { color: "#C6D7E9", fontSize: 10, fontWeight: "900", letterSpacing: 0.9 },
  camera: { flex: 1 },
  overlay: { flex: 1, justifyContent: "space-between", padding: 18, backgroundColor: "rgba(3, 7, 12, 0.12)" },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  closeButton: { backgroundColor: "rgba(7,10,15,0.75)", borderWidth: 1, borderColor: "rgba(234,247,255,0.18)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  closeText: { color: "#EAF7FF", fontSize: 9, fontWeight: "900", letterSpacing: 0.9 },
  liveBadge: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "rgba(7,10,15,0.75)", borderWidth: 1, borderColor: "rgba(40,231,255,0.35)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  liveDot: { width: 7, height: 7, borderRadius: 7, backgroundColor: "#72F6C3" },
  liveText: { color: "#EAF7FF", fontSize: 8, fontWeight: "900", letterSpacing: 0.8 },
  bottomPanel: { alignItems: "center", borderRadius: 22, padding: 16, backgroundColor: "rgba(7,10,15,0.82)", borderWidth: 1, borderColor: "rgba(234,247,255,0.16)" },
  message: { color: "#D7E6F2", fontSize: 12, lineHeight: 18, textAlign: "center", minHeight: 36 },
  shutter: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, borderColor: "#EAF7FF", alignItems: "center", justifyContent: "center", marginTop: 14 },
  shutterDisabled: { opacity: 0.65 },
  shutterInner: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#28E7FF" },
  hint: { color: "#839AB3", fontSize: 10, marginTop: 12 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.985 }] },
});
