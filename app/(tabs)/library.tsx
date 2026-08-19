import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";

import { SectionCard } from "@/components/ademola/section-card";
import { ADEmola_VOICES, compactVoiceId } from "@/lib/ademola";
import { loadAdemolaPreferences, saveAdemolaPreferences, selectVoice, type AdemolaPreferences } from "@/lib/ademola-preferences";
import { listAdemolaArtifacts, listAdemolaMemories, syncOwnerProfile, uploadAdemolaArtifact, type AdemolaArtifactRecord, type AdemolaMemoryRecord } from "@/lib/ademola-sync";
import { haptic } from "@/lib/haptics";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type LibrarySection = "voices" | "memory" | "files";

const sections: { id: LibrarySection; label: string }[] = [
  { id: "voices", label: "VOICES" },
  { id: "memory", label: "MEMORY" },
  { id: "files", label: "FILES" },
];

export default function LibraryScreen() {
  const [section, setSection] = useState<LibrarySection>("voices");
  const [preferences, setPreferences] = useState<AdemolaPreferences | null>(null);
  const [memories, setMemories] = useState<AdemolaMemoryRecord[]>([]);
  const [artifacts, setArtifacts] = useState<AdemolaArtifactRecord[]>([]);
  const [syncMessage, setSyncMessage] = useState("Sign in through Settings to load owner-scoped Supabase records.");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadPreferences = useCallback(() => {
    void loadAdemolaPreferences().then(setPreferences);
  }, []);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  const refreshCloudLibrary = async () => {
    if (!supabase || !isSupabaseConfigured) {
      setSyncMessage("Supabase configuration is unavailable in this build.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setSyncMessage("Sign in through Settings to load owner-scoped Supabase records.");
        return;
      }
      const [nextMemories, nextArtifacts] = await Promise.all([listAdemolaMemories(), listAdemolaArtifacts()]);
      setMemories(nextMemories);
      setArtifacts(nextArtifacts);
      setSyncMessage("Your private Ademola library is synchronized.");
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : "Unable to load the private library.");
    } finally {
      setLoading(false);
    }
  };

  const selectActiveVoice = async (voiceId: string) => {
    if (!preferences) return;
    const next = selectVoice(preferences, voiceId);
    await saveAdemolaPreferences(next);
    setPreferences(next);
    try {
      await syncOwnerProfile(next);
    } catch {
      // Local settings remain available when the owner session or network is unavailable.
    }
    haptic.success();
  };

  const importPrivateFile = async () => {
    if (!supabase || !isSupabaseConfigured) {
      setSyncMessage("Supabase configuration is unavailable in this build.");
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      multiple: false,
      type: "*/*",
    });
    if (result.canceled) return;

    setUploading(true);
    try {
      const artifact = await uploadAdemolaArtifact(result.assets[0]);
      setArtifacts((current) => [artifact, ...current]);
      setSyncMessage(`Imported ${artifact.title} into your private Ademola library.`);
      haptic.success();
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : "Unable to import this file.");
    } finally {
      setUploading(false);
    }
  };

  const renderVoiceLibrary = () => (
    <View style={styles.sectionWrap}>
      <SectionCard
        eyebrow="VOICE LIBRARY"
        title="Your selected Ademola voices."
        description="Voice selection is saved locally now and will synchronize to your owner profile after sign-in. Previews and spoken output require the protected ElevenLabs backend."
        accent="#72F6C3"
      />
      {ADEmola_VOICES.map((voice) => {
        const isActive = preferences?.activeVoiceId === voice.id;
        const isFallback = preferences?.fallbackVoiceId === voice.id;
        return (
          <View key={voice.id} style={[styles.voiceCard, isActive && styles.voiceCardActive]}>
            <View style={styles.voiceTopRow}>
              <View>
                <Text style={styles.voiceTitle}>{voice.label}</Text>
                <Text style={styles.voiceMeta}>{compactVoiceId(voice.id)} · {voice.provider}</Text>
              </View>
              <View style={[styles.voiceRole, isActive && styles.voiceRoleActive]}>
                <Text style={[styles.voiceRoleText, isActive && styles.voiceRoleTextActive]}>{isActive ? "ACTIVE" : isFallback ? "FALLBACK" : "AVAILABLE"}</Text>
              </View>
            </View>
            <Text style={styles.voiceDescription}>{voice.description}</Text>
            <View style={styles.voiceActions}>
              <Pressable
                onPress={() => Alert.alert("Voice preview", "A live preview will play here after the secure ElevenLabs voice endpoint is connected.")}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryButtonText}>PREVIEW</Text>
              </Pressable>
              <Pressable
                onPress={() => void selectActiveVoice(voice.id)}
                style={({ pressed }) => [styles.primaryButton, isActive && styles.primaryButtonDisabled, pressed && styles.pressed]}
                disabled={isActive}
              >
                <Text style={styles.primaryButtonText}>{isActive ? "SELECTED" : "USE THIS VOICE"}</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );

  const renderRecords = (kind: "memory" | "files") => {
    const records = kind === "memory" ? memories : artifacts;
    return (
      <View style={styles.sectionWrap}>
        <SectionCard
          eyebrow={kind === "memory" ? "LONG-TERM MEMORY" : "ARTIFACT STORAGE"}
          title={kind === "memory" ? "Retrieve what matters." : "Files stay owner-scoped."}
          description={syncMessage}
          accent={kind === "memory" ? "#8B6CFF" : "#28E7FF"}
        >
          <Pressable onPress={() => void refreshCloudLibrary()} style={({ pressed }) => [styles.syncButton, pressed && styles.pressed]}>
            {loading ? <ActivityIndicator color="#051017" /> : <Text style={styles.syncButtonText}>REFRESH PRIVATE LIBRARY</Text>}
          </Pressable>
          {kind === "files" ? (
            <Pressable onPress={() => void importPrivateFile()} style={({ pressed }) => [styles.importButton, pressed && styles.pressed]}>
              {uploading ? <ActivityIndicator color="#C6D7E9" /> : <Text style={styles.importButtonText}>IMPORT PRIVATE FILE</Text>}
            </Pressable>
          ) : null}
        </SectionCard>
        {records.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{loading ? "Synchronizing..." : "Nothing stored yet"}</Text>
            <Text style={styles.emptyCopy}>
              {kind === "memory"
                ? "Saved conversations and owner-approved memories will appear here after a secure session is connected."
                : "Import a document to store it in your private Supabase bucket. Generated artifacts will join the same owner-scoped library when the backend is connected."}
            </Text>
          </View>
        ) : (
          records.map((record) => (
            <View key={record.id} style={styles.recordCard}>
              <Text style={styles.recordTitle}>{record.title}</Text>
              <Text style={styles.recordMeta}>{new Date(record.created_at).toLocaleDateString()}</Text>
            </View>
          ))
        )}
      </View>
    );
  };

  const body = section === "voices" ? renderVoiceLibrary() : renderRecords(section);

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={[]}
      renderItem={null}
      ListHeaderComponent={
        <>
          <View style={styles.header}>
            <Text style={styles.eyebrow}>ADEMOLA / LIBRARY</Text>
            <Text style={styles.title}>Voice, memory, and files.</Text>
          </View>
          <View style={styles.segmentRow}>
            {sections.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  haptic.selection();
                  setSection(item.id);
                }}
                style={({ pressed }) => [styles.segment, section === item.id && styles.segmentActive, pressed && styles.pressed]}
              >
                <Text style={[styles.segmentText, section === item.id && styles.segmentTextActive]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
          {body}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#070A0F" },
  content: { padding: 20, paddingBottom: 120 },
  header: { marginBottom: 18 },
  eyebrow: { color: "#28E7FF", fontSize: 10, fontWeight: "800", letterSpacing: 1.8 },
  title: { color: "#EAF7FF", fontSize: 28, letterSpacing: -0.9, fontWeight: "800", marginTop: 10 },
  segmentRow: { flexDirection: "row", gap: 8, marginBottom: 18 },
  segment: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: "#223247", backgroundColor: "#0D1420" },
  segmentActive: { backgroundColor: "#19394A", borderColor: "#28E7FF" },
  segmentText: { color: "#94A9C0", fontSize: 10, fontWeight: "800", letterSpacing: 0.9 },
  segmentTextActive: { color: "#EAF7FF" },
  sectionWrap: { gap: 12 },
  voiceCard: { padding: 17, borderRadius: 22, borderWidth: 1, borderColor: "#223247", backgroundColor: "#0D1420" },
  voiceCardActive: { borderColor: "#72F6C3", backgroundColor: "#0F2121" },
  voiceTopRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  voiceTitle: { color: "#EAF7FF", fontSize: 16, fontWeight: "700" },
  voiceMeta: { color: "#839AB3", fontSize: 11, marginTop: 5 },
  voiceRole: { alignSelf: "flex-start", backgroundColor: "#172331", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 5 },
  voiceRoleActive: { backgroundColor: "#1C4A3B" },
  voiceRoleText: { color: "#94A9C0", fontSize: 8, letterSpacing: 0.8, fontWeight: "900" },
  voiceRoleTextActive: { color: "#72F6C3" },
  voiceDescription: { color: "#9FB3C8", fontSize: 13, lineHeight: 19, marginTop: 14 },
  voiceActions: { flexDirection: "row", gap: 9, marginTop: 16 },
  secondaryButton: { flex: 0.8, minHeight: 42, justifyContent: "center", alignItems: "center", borderRadius: 12, borderWidth: 1, borderColor: "#304762" },
  secondaryButtonText: { color: "#C6D7E9", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  primaryButton: { flex: 1.4, minHeight: 42, justifyContent: "center", alignItems: "center", borderRadius: 12, backgroundColor: "#28E7FF" },
  primaryButtonDisabled: { backgroundColor: "#2B5A5D" },
  primaryButtonText: { color: "#061016", fontSize: 10, fontWeight: "900", letterSpacing: 0.7 },
  syncButton: { minHeight: 42, justifyContent: "center", alignItems: "center", borderRadius: 12, backgroundColor: "#28E7FF" },
  syncButtonText: { color: "#061016", fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  importButton: { minHeight: 42, justifyContent: "center", alignItems: "center", borderRadius: 12, borderWidth: 1, borderColor: "#28E7FF", marginTop: 10 },
  importButtonText: { color: "#28E7FF", fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  emptyState: { borderRadius: 20, borderWidth: 1, borderColor: "#1E3045", backgroundColor: "#0A1019", padding: 18 },
  emptyTitle: { color: "#EAF7FF", fontSize: 15, fontWeight: "700" },
  emptyCopy: { color: "#8FA4BB", fontSize: 13, lineHeight: 19, marginTop: 7 },
  recordCard: { borderRadius: 18, borderWidth: 1, borderColor: "#1E3045", backgroundColor: "#0D1420", padding: 15 },
  recordTitle: { color: "#EAF7FF", fontSize: 15, fontWeight: "700" },
  recordMeta: { color: "#8097B0", fontSize: 11, marginTop: 6 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
});
