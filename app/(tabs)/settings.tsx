import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import * as Linking from "expo-linking";

import { SectionCard } from "@/components/ademola/section-card";
import { PROVIDER_ROLES } from "@/lib/ademola";
import { loadAdemolaPreferences, saveAdemolaPreferences, type AdemolaPreferences } from "@/lib/ademola-preferences";
import { syncOwnerProfile } from "@/lib/ademola-sync";
import { haptic } from "@/lib/haptics";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export default function SettingsScreen() {
  const [preferences, setPreferences] = useState<AdemolaPreferences | null>(null);
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState("Connect your owner account to sync across devices.");

  useEffect(() => {
    void loadAdemolaPreferences().then(setPreferences);
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user.email ?? null);
      if (data.session?.user.email) setAuthMessage("Owner session connected to Supabase.");
    });
  }, []);

  const updatePreferences = async (partial: Partial<AdemolaPreferences>) => {
    if (!preferences) return;
    const next = { ...preferences, ...partial };
    await saveAdemolaPreferences(next);
    setPreferences(next);
    try {
      await syncOwnerProfile(next);
    } catch {
      // Local controls must continue working if the user is offline or has not authenticated yet.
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
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) {
      setAuthMessage(error.message);
      return;
    }
    haptic.success();
    setAuthMessage("Magic link sent. Add this app redirect URL in Supabase Auth settings if prompted, then return to Ademola after verifying email.");
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ADEMOLA / OWNER CONTROLS</Text>
        <Text style={styles.title}>Private by default. Capable by approval.</Text>
      </View>

      <SectionCard eyebrow="OWNER & CREATOR" title="Demola Sebiomo" description="Owner profile and mixed-permission controls will synchronize after secure Supabase authentication." accent="#EAF7FF">
        <Text style={styles.ownerMeta}>{sessionEmail ?? "No owner session connected"}</Text>
      </SectionCard>

      <SectionCard eyebrow="SUPABASE AUTH" title="Connect your owner profile" description={authMessage} accent="#72F6C3">
        <View style={styles.authRow}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="owner@email.com"
            placeholderTextColor="#62758D"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.emailInput}
          />
          <Pressable onPress={() => void sendMagicLink()} style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}>
            <Text style={styles.linkButtonText}>LINK</Text>
          </Pressable>
        </View>
      </SectionCard>

      <SectionCard eyebrow="PRIVACY" title="Listening and motion controls" description="Privacy mode stops microphone-reactive features. Reduced motion retains hierarchy while minimizing orbital animation." accent="#28E7FF">
        <View style={styles.wakePhraseBlock}>
          <Text style={styles.settingTitle}>Wake phrase</Text>
          <TextInput
            value={preferences?.wakePhrase ?? "Ademola"}
            onChangeText={(wakePhrase) => void updatePreferences({ wakePhrase })}
            placeholder="Ademola"
            placeholderTextColor="#62758D"
            autoCapitalize="words"
            maxLength={48}
            style={styles.wakePhraseInput}
          />
          <Text style={styles.settingDetail}>This phrase is saved now. The future local wake-word service will receive it through a protected backend configuration.</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}><Text style={styles.settingTitle}>Privacy mode</Text><Text style={styles.settingDetail}>Pause future wake-word and microphone features.</Text></View>
          <Switch value={preferences?.privacyMode ?? false} onValueChange={(privacyMode) => void updatePreferences({ privacyMode })} trackColor={{ false: "#27394E", true: "#28E7FF" }} thumbColor="#EAF7FF" />
        </View>
        <View style={styles.divider} />
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}><Text style={styles.settingTitle}>Reduced motion</Text><Text style={styles.settingDetail}>Reduce the holographic core’s orbital movement.</Text></View>
          <Switch value={preferences?.reducedMotion ?? false} onValueChange={(reducedMotion) => void updatePreferences({ reducedMotion })} trackColor={{ false: "#27394E", true: "#28E7FF" }} thumbColor="#EAF7FF" />
        </View>
      </SectionCard>

      <View style={styles.providerHeader}><Text style={styles.providerHeading}>Provider routing</Text><Text style={styles.providerSubheading}>SERVER-SIDE ONLY</Text></View>
      {PROVIDER_ROLES.map((item) => (
        <View key={item.role} style={styles.providerCard}>
          <View style={styles.providerTitleRow}><Text style={styles.providerRole}>{item.role}</Text><Text style={styles.providerName}>{item.provider}</Text></View>
          <Text style={styles.providerDetail}>{item.detail}</Text>
        </View>
      ))}

      <SectionCard eyebrow="MIXED PERMISSIONS" title="Controls that preserve your authority" description="Harmless internal actions can proceed automatically. External, costly, destructive, publishing, financial, or privacy-sensitive actions must request owner approval." accent="#FFB84D">
        <Pressable onPress={() => Alert.alert("Permission policy", "The next backend milestone will persist approval requests and task history in Supabase.")} style={({ pressed }) => [styles.policyButton, pressed && styles.pressed]}>
          <Text style={styles.policyButtonText}>VIEW POLICY CONTRACT</Text>
        </Pressable>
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
  settingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 16 },
  settingCopy: { flex: 1 },
  settingTitle: { color: "#EAF7FF", fontSize: 14, fontWeight: "700" },
  settingDetail: { color: "#8FA4BB", fontSize: 12, lineHeight: 17, marginTop: 4 },
  wakePhraseBlock: { gap: 8 },
  wakePhraseInput: { minHeight: 44, color: "#EAF7FF", fontSize: 14, borderRadius: 11, borderWidth: 1, borderColor: "#263B54", backgroundColor: "#070A0F", paddingHorizontal: 12 },
  divider: { height: 1, backgroundColor: "#203147", marginVertical: 15 },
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
