import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";

import { SectionCard } from "@/components/ademola/section-card";
import { PROVIDER_ROLES } from "@/lib/ademola";
import { type StorageMode, loadAdemolaPreferences, saveAdemolaPreferences, type AdemolaPreferences } from "@/lib/ademola-preferences";
import { type DeviceAccessItem, copyToDeviceClipboard, getDeviceAccess, openDeviceSettings, requestDeviceAccess } from "@/lib/ademola-device";
import { storageModeLabel } from "@/lib/ademola-storage";
import { syncOwnerProfile } from "@/lib/ademola-sync";
import { haptic } from "@/lib/haptics";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

const STORAGE_MODES: StorageMode[] = ["device", "cloud", "device_cloud"];

function accessLabel(state: DeviceAccessItem["state"]) {
  if (state === "granted") return "ON";
  if (state === "on_demand") return "ON DEMAND";
  if (state === "unavailable") return "UNAVAILABLE";
  return "OFF";
}

export default function SettingsScreen() {
  const router = useRouter();
  const [preferences, setPreferences] = useState<AdemolaPreferences | null>(null);
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState("Connect your owner account to sync across devices.");
  const [deviceAccess, setDeviceAccess] = useState<DeviceAccessItem[]>([]);
  const [deviceMessage, setDeviceMessage] = useState("Ademola reads actual Android permission states. It never simulates access.");

  const refreshDeviceAccess = useCallback(async () => {
    try {
      setDeviceAccess(await getDeviceAccess());
    } catch {
      setDeviceMessage("Android permission state could not be read on this runtime. Test Device Access in an Android build.");
    }
  }, []);

  useEffect(() => {
    void loadAdemolaPreferences().then(setPreferences);
    void refreshDeviceAccess();
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user.email ?? null);
      if (data.session?.user.email) setAuthMessage("Owner session connected to Supabase.");
    });
  }, [refreshDeviceAccess]);

  const updatePreferences = async (partial: Partial<AdemolaPreferences>) => {
    if (!preferences) return;
    const next = { ...preferences, ...partial };
    await saveAdemolaPreferences(next);
    setPreferences(next);
    try {
      await syncOwnerProfile(next);
    } catch {
      // Device-local settings remain usable while offline or before owner sign-in.
    }
    haptic.medium();
  };

  const sendMagicLink = async () => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthMessage("Supabase configuration is unavailable in this build.");
      return;
    }
    const normalizedEmail = email.trim();
    if (!normalizedEmail.includes("@")) {
      setAuthMessage("Enter a valid email address first.");
      return;
    }
    const redirectTo = Linking.createURL("oauth/callback");
    const { error } = await supabase.auth.signInWithOtp({ email: normalizedEmail, options: { emailRedirectTo: redirectTo } });
    if (error) {
      setAuthMessage(error.message);
      return;
    }
    haptic.success();
    setAuthMessage("Magic link sent. Add this app redirect URL in Supabase Auth settings if prompted, then return to Ademola after verifying email.");
  };

  const handleDeviceAccess = async (item: DeviceAccessItem) => {
    if (item.id === "files") {
      Alert.alert("Files & Documents", "Android presents a system picker when you import or export a file. Ademola does not receive permanent unrestricted document access.");
      return;
    }
    if (!item.canAskAgain && item.state === "denied") {
      Alert.alert("Permission blocked", "Android requires you to re-enable this permission in the system settings.", [
        { text: "Not now", style: "cancel" },
        { text: "Open settings", onPress: () => void openDeviceSettings() },
      ]);
      return;
    }
    const next = await requestDeviceAccess(item.id);
    await refreshDeviceAccess();
    if (next?.state === "granted") {
      haptic.success();
      setDeviceMessage(`${next.title} is available to Ademola.`);
      if (item.id === "camera") router.push("/capture" as never);
      if (item.id === "microphone") router.push("/voice-capture" as never);
    } else if (next?.state === "denied") {
      setDeviceMessage(`${next.title} remains unavailable. You can change it later in Android settings.`);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ADEMOLA / OWNER CONTROLS</Text>
        <Text style={styles.title}>Private by default. Native by permission.</Text>
      </View>

      <SectionCard eyebrow="OWNER & CREATOR" title="Demola Sebiomo" description="Owner profile, device policy, and selected voice settings can synchronize after secure Supabase authentication." accent="#EAF7FF">
        <Text style={styles.ownerMeta}>{sessionEmail ?? "No owner session connected"}</Text>
      </SectionCard>

      <SectionCard eyebrow="SUPABASE AUTH" title="Connect your owner profile" description={authMessage} accent="#72F6C3">
        <View style={styles.authRow}>
          <TextInput value={email} onChangeText={setEmail} placeholder="owner@email.com" placeholderTextColor="#62758D" keyboardType="email-address" autoCapitalize="none" style={styles.emailInput} />
          <Pressable onPress={() => void sendMagicLink()} style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}><Text style={styles.linkButtonText}>LINK</Text></Pressable>
        </View>
      </SectionCard>

      <SectionCard eyebrow="DEVICE ACCESS" title="Android controls the boundary" description={deviceMessage} accent="#28E7FF">
        <View style={styles.accessList}>
          {deviceAccess.map((item) => (
            <View key={item.id} style={styles.accessRow}>
              <View style={styles.accessCopy}>
                <Text style={styles.settingTitle}>{item.title}</Text>
                <Text style={styles.settingDetail}>{item.detail}</Text>
              </View>
              <Pressable onPress={() => void handleDeviceAccess(item)} style={({ pressed }) => [styles.accessButton, item.state === "granted" && styles.accessButtonOn, pressed && styles.pressed]}>
                <Text style={[styles.accessButtonText, item.state === "granted" && styles.accessButtonTextOn]}>{accessLabel(item.state)}</Text>
              </Pressable>
            </View>
          ))}
        </View>
        <Pressable onPress={() => void openDeviceSettings()} style={({ pressed }) => [styles.settingsButton, pressed && styles.pressed]}>
          <Text style={styles.settingsButtonText}>OPEN ANDROID APP SETTINGS</Text>
        </Pressable>
      </SectionCard>

      <SectionCard eyebrow="STORAGE POLICY" title="Keep data where you choose" description="Device only preserves a private on-phone copy. Cloud only syncs through Supabase. Device + Cloud keeps both, subject to your permissions and sign-in state." accent="#8B6CFF">
        <View style={styles.modeRow}>
          {STORAGE_MODES.map((mode) => (
            <Pressable key={mode} onPress={() => void updatePreferences({ storageMode: mode })} style={({ pressed }) => [styles.modeButton, preferences?.storageMode === mode && styles.modeButtonActive, pressed && styles.pressed]}>
              <Text style={[styles.modeButtonText, preferences?.storageMode === mode && styles.modeButtonTextActive]}>{storageModeLabel(mode).replace(" ", "\n")}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}><Text style={styles.settingTitle}>Automatic file save</Text><Text style={styles.settingDetail}>When an approved backend returns a generated asset, save it according to the selected storage policy.</Text></View>
          <Switch value={preferences?.automaticFileSave ?? false} onValueChange={(automaticFileSave) => void updatePreferences({ automaticFileSave })} trackColor={{ false: "#27394E", true: "#8B6CFF" }} thumbColor="#EAF7FF" />
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}><Text style={styles.settingTitle}>Cloud synchronization</Text><Text style={styles.settingDetail}>Allow memories, settings, metadata, and cloud-mode files to synchronize through Supabase.</Text></View>
          <Switch value={preferences?.cloudSync ?? true} onValueChange={(cloudSync) => void updatePreferences({ cloudSync })} trackColor={{ false: "#27394E", true: "#8B6CFF" }} thumbColor="#EAF7FF" />
        </View>
      </SectionCard>

      <SectionCard eyebrow="PRIVACY" title="Listening and motion controls" description="Privacy mode disables voice activation. Reduced motion retains hierarchy while minimizing orbital animation." accent="#28E7FF">
        <View style={styles.wakePhraseBlock}>
          <Text style={styles.settingTitle}>Wake phrase</Text>
          <TextInput value={preferences?.wakePhrase ?? "Ademola"} onChangeText={(wakePhrase) => void updatePreferences({ wakePhrase })} placeholder="Ademola" placeholderTextColor="#62758D" autoCapitalize="words" maxLength={48} style={styles.wakePhraseInput} />
          <Text style={styles.settingDetail}>The phrase is stored locally now. A future on-device wake-word service must be enabled before hands-free listening is available.</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}><Text style={styles.settingTitle}>Privacy mode</Text><Text style={styles.settingDetail}>Pause future wake-word and microphone-reactive features.</Text></View>
          <Switch value={preferences?.privacyMode ?? false} onValueChange={(privacyMode) => void updatePreferences({ privacyMode })} trackColor={{ false: "#27394E", true: "#28E7FF" }} thumbColor="#EAF7FF" />
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}><Text style={styles.settingTitle}>Reduced motion</Text><Text style={styles.settingDetail}>Reduce the holographic core’s orbital movement.</Text></View>
          <Switch value={preferences?.reducedMotion ?? false} onValueChange={(reducedMotion) => void updatePreferences({ reducedMotion })} trackColor={{ false: "#27394E", true: "#28E7FF" }} thumbColor="#EAF7FF" />
        </View>
        <Pressable onPress={() => void copyToDeviceClipboard(preferences?.wakePhrase ?? "Ademola")} style={({ pressed }) => [styles.clipboardButton, pressed && styles.pressed]}>
          <Text style={styles.clipboardButtonText}>COPY WAKE PHRASE</Text>
        </Pressable>
      </SectionCard>

      <View style={styles.providerHeader}><Text style={styles.providerHeading}>Provider routing</Text><Text style={styles.providerSubheading}>BACKEND ONLY</Text></View>
      {PROVIDER_ROLES.map((item) => (
        <View key={item.role} style={styles.providerCard}>
          <View style={styles.providerTitleRow}><Text style={styles.providerRole}>{item.role}</Text><Text style={styles.providerName}>{item.provider}</Text></View>
          <Text style={styles.providerDetail}>{item.detail}</Text>
        </View>
      ))}

      <SectionCard eyebrow="MIXED PERMISSIONS" title="Controls that preserve your authority" description="Harmless internal actions can proceed automatically. External, costly, destructive, publishing, financial, or privacy-sensitive actions must request owner approval." accent="#FFB84D">
        <Pressable onPress={() => Alert.alert("Permission policy", "Ademola will persist approval requests and task history in Supabase when the protected backend is connected.")} style={({ pressed }) => [styles.policyButton, pressed && styles.pressed]}><Text style={styles.policyButtonText}>VIEW POLICY CONTRACT</Text></Pressable>
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#070A0F" },
  content: { padding: 20, paddingBottom: 120, gap: 13 },
  header: { marginBottom: 4 },
  eyebrow: { color: "#28E7FF", fontSize: 10, fontWeight: "800", letterSpacing: 1.8 },
  title: { color: "#EAF7FF", fontSize: 28, lineHeight: 34, letterSpacing: -0.9, fontWeight: "800", marginTop: 10 },
  ownerMeta: { color: "#94A9C0", fontSize: 12 },
  authRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#070A0F", borderRadius: 14, borderWidth: 1, borderColor: "#263B54", paddingLeft: 13 },
  emailInput: { flex: 1, color: "#EAF7FF", minHeight: 48, fontSize: 14 },
  linkButton: { minHeight: 36, minWidth: 56, marginRight: 6, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#72F6C3" },
  linkButtonText: { color: "#07110E", fontSize: 10, fontWeight: "900", letterSpacing: 0.9 },
  accessList: { gap: 14 },
  accessRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  accessCopy: { flex: 1 },
  accessButton: { minWidth: 82, minHeight: 34, justifyContent: "center", alignItems: "center", borderRadius: 9, borderWidth: 1, borderColor: "#344962", backgroundColor: "#111B28", paddingHorizontal: 7 },
  accessButtonOn: { borderColor: "#72F6C3", backgroundColor: "#183D34" },
  accessButtonText: { color: "#FFB84D", fontSize: 8, fontWeight: "900", letterSpacing: 0.7 },
  accessButtonTextOn: { color: "#72F6C3" },
  settingsButton: { minHeight: 42, justifyContent: "center", alignItems: "center", borderRadius: 12, borderWidth: 1, borderColor: "#28E7FF", marginTop: 16 },
  settingsButtonText: { color: "#28E7FF", fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  settingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 16 },
  settingCopy: { flex: 1 },
  settingTitle: { color: "#EAF7FF", fontSize: 14, fontWeight: "700" },
  settingDetail: { color: "#8FA4BB", fontSize: 12, lineHeight: 17, marginTop: 4 },
  wakePhraseBlock: { gap: 8 },
  wakePhraseInput: { minHeight: 44, color: "#EAF7FF", fontSize: 14, borderRadius: 11, borderWidth: 1, borderColor: "#263B54", backgroundColor: "#070A0F", paddingHorizontal: 12 },
  divider: { height: 1, backgroundColor: "#203147", marginVertical: 15 },
  modeRow: { flexDirection: "row", gap: 8 },
  modeButton: { flex: 1, minHeight: 62, borderRadius: 13, borderWidth: 1, borderColor: "#263B54", justifyContent: "center", alignItems: "center", paddingHorizontal: 7 },
  modeButtonActive: { borderColor: "#8B6CFF", backgroundColor: "#1A1737" },
  modeButtonText: { color: "#8FA4BB", fontSize: 10, lineHeight: 14, fontWeight: "800", textAlign: "center", textTransform: "uppercase" },
  modeButtonTextActive: { color: "#D8CDFF" },
  clipboardButton: { minHeight: 40, justifyContent: "center", alignItems: "center", borderRadius: 11, borderWidth: 1, borderColor: "#304762", marginTop: 16 },
  clipboardButtonText: { color: "#C6D7E9", fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  providerHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 5, marginBottom: -2 },
  providerHeading: { color: "#EAF7FF", fontSize: 16, fontWeight: "700" },
  providerSubheading: { color: "#FFB84D", fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  providerCard: { borderRadius: 18, borderWidth: 1, borderColor: "#1E3045", backgroundColor: "#0D1420", padding: 15 },
  providerTitleRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  providerRole: { color: "#9FB3C8", fontSize: 11, fontWeight: "700" },
  providerName: { color: "#28E7FF", fontSize: 11, fontWeight: "800" },
  providerDetail: { color: "#788EA5", fontSize: 12, lineHeight: 18, marginTop: 7 },
  policyButton: { minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: "#FFB84D", marginTop: 3 },
  policyButtonText: { color: "#FFCB80", fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
});
