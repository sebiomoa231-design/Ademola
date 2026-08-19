import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useRouter } from "expo-router";

import { addLocalAdemolaArtifact, keepsCloudCopy, keepsDeviceCopy } from "@/lib/ademola-storage";
import { loadAdemolaPreferences } from "@/lib/ademola-preferences";
import { uploadAdemolaArtifact } from "@/lib/ademola-sync";
import { ademolaBackend } from "@/lib/ademola-backend";
import { haptic } from "@/lib/haptics";

export default function VoiceCaptureScreen() {
  const router = useRouter();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const [status, setStatus] = useState("Ready to record a private voice note.");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
  }, []);

  const beginRecording = async () => {
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      setStatus("Microphone access was not granted. You can change this in Android settings.");
      haptic.medium();
      return;
    }
    try {
      await recorder.prepareToRecordAsync();
      recorder.record();
      setStatus("Recording locally. Tap STOP when you are finished.");
      haptic.selection();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to start microphone recording.");
      haptic.medium();
    }
  };

  const endRecording = async () => {
    setSaving(true);
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) throw new Error("The recording did not produce an audio file.");
      const preferences = await loadAdemolaPreferences();
      const asset = { name: `ademola-voice-${Date.now()}.m4a`, uri, mimeType: "audio/m4a" };
      const destinations: string[] = [];
      if (keepsDeviceCopy(preferences.storageMode)) {
        await addLocalAdemolaArtifact(asset);
        destinations.push("private device vault");
      }
      if (keepsCloudCopy(preferences.storageMode) && preferences.cloudSync) {
        await uploadAdemolaArtifact(asset);
        destinations.push("private cloud library");
      }
      if (keepsCloudCopy(preferences.storageMode) && !preferences.cloudSync) {
        destinations.push("cloud copy skipped because Cloud synchronization is off");
      }
      const transcriptionState = ademolaBackend.configured
        ? " The configured backend can now receive this recording for transcription when its STT route is enabled."
        : " Transcription will remain unavailable until the dedicated FastAPI backend is connected.";
      setStatus(`Saved to ${destinations.join(" and ")}.${transcriptionState}`);
      haptic.success();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to stop and save the recording.");
      haptic.medium();
    } finally {
      setSaving(false);
    }
  };

  const isRecording = recorderState.isRecording;
  return <View style={styles.screen}>
    <View style={styles.header}><Pressable onPress={() => router.back()} style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}><Text style={styles.closeText}>CLOSE</Text></Pressable><Text style={styles.eyebrow}>ADEMOLA / VOICE CAPTURE</Text></View>
    <View style={styles.center}><View style={[styles.waveRing, isRecording && styles.waveRingActive]}><View style={[styles.core, isRecording && styles.coreActive]}>{saving ? <ActivityIndicator color="#061016" /> : <Text style={styles.coreLabel}>{isRecording ? "REC" : "VOICE"}</Text>}</View></View><Text style={styles.title}>{isRecording ? "Listening locally" : "Voice note capture"}</Text><Text style={styles.status}>{status}</Text></View>
    <View style={styles.controls}><Pressable onPress={() => void (isRecording ? endRecording() : beginRecording())} disabled={saving} style={({ pressed }) => [styles.recordButton, isRecording && styles.stopButton, saving && styles.disabled, pressed && styles.pressed]}><Text style={styles.recordText}>{saving ? "SAVING" : isRecording ? "STOP & SAVE" : "START RECORDING"}</Text></Pressable><Text style={styles.footnote}>The microphone is never opened until you explicitly start recording.</Text></View>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, paddingTop: 56, backgroundColor: "#070A0F", justifyContent: "space-between" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  closeButton: { borderColor: "#304762", borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  closeText: { color: "#EAF7FF", fontSize: 9, fontWeight: "900", letterSpacing: 0.9 },
  eyebrow: { color: "#28E7FF", fontSize: 9, fontWeight: "900", letterSpacing: 1.2 },
  center: { alignItems: "center", paddingHorizontal: 14 },
  waveRing: { width: 188, height: 188, borderRadius: 94, borderWidth: 1, borderColor: "rgba(40,231,255,0.48)", alignItems: "center", justifyContent: "center", shadowColor: "#28E7FF", shadowOpacity: 0.35, shadowRadius: 22, elevation: 10 },
  waveRingActive: { borderColor: "#FF4D6D", shadowColor: "#FF4D6D", transform: [{ scale: 1.04 }] },
  core: { width: 118, height: 118, borderRadius: 59, alignItems: "center", justifyContent: "center", backgroundColor: "#28E7FF" },
  coreActive: { backgroundColor: "#FF4D6D" },
  coreLabel: { color: "#061016", fontSize: 14, fontWeight: "900", letterSpacing: 1.4 },
  title: { color: "#EAF7FF", fontSize: 27, fontWeight: "800", letterSpacing: -0.8, marginTop: 28, textAlign: "center" },
  status: { color: "#A9BDD0", fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 10, minHeight: 60 },
  controls: { gap: 12 },
  recordButton: { minHeight: 54, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "#28E7FF" },
  stopButton: { backgroundColor: "#FF4D6D" },
  disabled: { opacity: 0.65 },
  recordText: { color: "#061016", fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  footnote: { color: "#839AB3", fontSize: 10, lineHeight: 15, textAlign: "center" },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
});
