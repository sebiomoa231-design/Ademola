import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { HolographicCore } from "@/components/ademola/holographic-core";
import { SectionCard } from "@/components/ademola/section-card";
import { type AssistantMode, CAPABILITIES, MODE_COPY } from "@/lib/ademola";
import { loadAdemolaPreferences, type AdemolaPreferences } from "@/lib/ademola-preferences";
import { haptic } from "@/lib/haptics";
import { isSupabaseConfigured } from "@/lib/supabase";
import { captureWorkspaceCommand, loadWorkspace } from "@/lib/ademola-workspace";
import { interpretAdemolaCommand } from "@/lib/ademola-intents";
import { addLocalAdemolaMemory } from "@/lib/ademola-memory";
import { ademolaBackend, sendAdemolaConversation } from "@/lib/ademola-backend";

export default function AdemolaHomeScreen() {
  const router = useRouter();
  const [command, setCommand] = useState("");
  const [mode, setMode] = useState<AssistantMode>("standby");
  const [preferences, setPreferences] = useState<AdemolaPreferences | null>(null);
  const [response, setResponse] = useState<string | null>(null);

  const loadPreferences = useCallback(() => {
    void loadAdemolaPreferences().then(setPreferences);
  }, []);

  useFocusEffect(loadPreferences);

  useEffect(() => {
    if (preferences?.privacyMode) setMode("privacy");
  }, [preferences?.privacyMode]);

  const activateVoice = () => {
    if (preferences?.privacyMode) {
      Alert.alert("Privacy mode is on", "Turn off privacy mode in Settings before activating voice input.");
      return;
    }
    haptic.medium();
    setMode("listening");
  };

  const queueCommand = async () => {
    const trimmed = command.trim();
    if (!trimmed) return;
    haptic.light();
    setMode("thinking");
    setCommand("");
    const intent = interpretAdemolaCommand(trimmed);
    const workspace = await loadWorkspace();
    if (intent.kind === "memory") await addLocalAdemolaMemory(trimmed);
    await captureWorkspaceCommand(workspace, trimmed, intent.detail);
    if (ademolaBackend.configured) {
      try {
        setMode("processing");
        const backendResponse = await sendAdemolaConversation([{ role: "user", content: trimmed }]);
        const responseMode = backendResponse.state && backendResponse.state in MODE_COPY
          ? backendResponse.state as AssistantMode
          : "speaking";
        setMode(responseMode);
        setResponse(backendResponse.reply);
        if (backendResponse.approval_required) {
          Alert.alert("Owner approval required", backendResponse.message ?? "Ademola is waiting for your approval before taking this action.");
        }
        return;
      } catch (error) {
        setMode("error");
        setResponse(error instanceof Error ? error.message : "The protected backend could not complete this request.");
        return;
      }
    }
    setMode(intent.mode);
    setResponse(null);
    Alert.alert(
      intent.label,
      intent.detail,
      [
        { text: "Open workspace", onPress: () => router.push("/(tabs)/workspace" as never) },
        { text: "Keep working", style: "cancel" },
      ],
    );
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.brand}>ADEMOLA</Text>
          <Text style={styles.subtitle}>Spatial intelligence environment</Text>
        </View>
        <Pressable onPress={() => router.push("/(tabs)/settings" as never)} style={({ pressed }) => [styles.statusButton, pressed && styles.pressed]}>
          <View style={[styles.statusDot, { backgroundColor: preferences?.privacyMode ? "#527394" : "#72F6C3" }]} />
          <Text style={styles.statusText}>{preferences?.privacyMode ? "PRIVATE" : "READY"}</Text>
        </Pressable>
      </View>

      <HolographicCore mode={mode} reducedMotion={preferences?.reducedMotion} onPress={activateVoice} />

      <SectionCard
        eyebrow="COMMAND CORE"
        title="Good evening, Demola."
        description="Use a typed command now. Hands-free wake-word control will connect through the protected voice backend."
      >
        <View style={styles.commandShell}>
          <TextInput
            value={command}
            onChangeText={setCommand}
            onSubmitEditing={queueCommand}
            placeholder="Ask Ademola anything"
            placeholderTextColor="#62758D"
            returnKeyType="send"
            style={styles.commandInput}
          />
          <Pressable onPress={queueCommand} style={({ pressed }) => [styles.sendButton, pressed && styles.pressed]}>
            <Text style={styles.sendText}>SEND</Text>
          </Pressable>
        </View>
      </SectionCard>

      {response ? <SectionCard eyebrow={mode === "error" ? "BACKEND STATUS" : "ADEMOLA RESPONSE"} title={mode === "error" ? "Cloud command unavailable" : "Ademola"} description={response} accent={mode === "error" ? "#FF4D6D" : "#72F6C3"} /> : null}

      <View style={styles.quickHeader}>
        <Text style={styles.quickTitle}>Capability orbit</Text>
        <Pressable onPress={() => router.push("/(tabs)/capabilities" as never)}>
          <Text style={styles.viewAll}>VIEW ALL</Text>
        </Pressable>
      </View>
      <View style={styles.quickGrid}>
        {CAPABILITIES.slice(0, 4).map((capability) => (
          <Pressable
            key={capability.id}
            onPress={() => router.push((capability.id === "voice" ? "/(tabs)/library" : "/(tabs)/capabilities") as never)}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <View style={[styles.capabilityLight, { backgroundColor: capability.color }]} />
            <Text style={styles.quickCardTitle}>{capability.title}</Text>
            <Text style={styles.quickCardStatus}>{capability.status === "configured" ? "READY" : "ROUTED"}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.connectionRow}>
        <View style={styles.connectionItem}>
          <Text style={styles.connectionLabel}>SUPABASE</Text>
          <Text style={[styles.connectionValue, { color: isSupabaseConfigured ? "#72F6C3" : "#FF4D6D" }]}>
            {isSupabaseConfigured ? "CONFIGURED" : "MISSING"}
          </Text>
        </View>
        <View style={styles.connectionDivider} />
        <View style={styles.connectionItem}>
          <Text style={styles.connectionLabel}>VOICE</Text>
          <Text style={styles.connectionValue}>2 PROFILES</Text>
        </View>
        <View style={styles.connectionDivider} />
        <View style={styles.connectionItem}>
          <Text style={styles.connectionLabel}>BACKEND</Text>
          <Text style={[styles.connectionValue, { color: ademolaBackend.configured ? "#72F6C3" : "#FFB84D" }]}>{ademolaBackend.configured ? "CONNECTED" : "IN SETUP"}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#070A0F" },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 120, gap: 20 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { color: "#EAF7FF", fontSize: 20, fontWeight: "800", letterSpacing: 3 },
  subtitle: { color: "#6E839C", fontSize: 11, marginTop: 4, letterSpacing: 0.2 },
  statusButton: { flexDirection: "row", gap: 7, alignItems: "center", borderWidth: 1, borderColor: "#23344A", backgroundColor: "#0D1420", paddingHorizontal: 11, paddingVertical: 8, borderRadius: 999 },
  statusDot: { width: 7, height: 7, borderRadius: 99 },
  statusText: { color: "#C6D7E9", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  commandShell: { flexDirection: "row", alignItems: "center", backgroundColor: "#070A0F", borderRadius: 16, borderWidth: 1, borderColor: "#263B54", paddingLeft: 14 },
  commandInput: { flex: 1, color: "#EAF7FF", minHeight: 52, fontSize: 14 },
  sendButton: { height: 38, justifyContent: "center", alignItems: "center", backgroundColor: "#28E7FF", borderRadius: 11, paddingHorizontal: 14, marginRight: 7 },
  sendText: { color: "#051017", fontSize: 10, fontWeight: "900", letterSpacing: 1.1 },
  quickHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 },
  quickTitle: { color: "#EAF7FF", fontSize: 16, fontWeight: "700" },
  viewAll: { color: "#28E7FF", fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickCard: { width: "48.5%", borderRadius: 18, borderWidth: 1, borderColor: "#1E3045", backgroundColor: "#0D1420", padding: 14, minHeight: 104 },
  capabilityLight: { width: 8, height: 8, borderRadius: 8, marginBottom: 17 },
  quickCardTitle: { color: "#EAF7FF", fontSize: 15, fontWeight: "700" },
  quickCardStatus: { color: "#6E839C", fontSize: 9, fontWeight: "800", letterSpacing: 1.1, marginTop: 6 },
  connectionRow: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#1E3045", borderRadius: 18, backgroundColor: "#0A1019", paddingVertical: 14 },
  connectionItem: { flex: 1, alignItems: "center", gap: 5 },
  connectionDivider: { width: 1, height: 26, backgroundColor: "#203147" },
  connectionLabel: { color: "#62758D", fontSize: 8, fontWeight: "800", letterSpacing: 1 },
  connectionValue: { color: "#C6D7E9", fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
});
