import { supabase } from "@/lib/supabase";
import { loadAdemolaPreferences } from "@/lib/ademola-preferences";
import { syncOwnerProfile } from "@/lib/ademola-sync";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OAuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    code?: string;
    state?: string;
    error?: string;
    access_token?: string;
    refresh_token?: string;
    error_description?: string;
  }>();
  const [status, setStatus] = useState<"processing" | "success" | "error">("processing");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        if (!supabase) throw new Error("Supabase is not configured in this app build.");

        const url = await Linking.getInitialURL();
        const parsed = url ? new URL(url) : null;
        const hashParams = new URLSearchParams(parsed?.hash.replace(/^#/, "") ?? "");
        const searchParams = parsed?.searchParams;
        const error = params.error ?? searchParams?.get("error") ?? hashParams.get("error");
        if (error) {
          setStatus("error");
          setErrorMessage(params.error_description ?? searchParams?.get("error_description") ?? "Authentication was not completed.");
          return;
        }

        const accessToken = params.access_token ?? hashParams.get("access_token");
        const refreshToken = params.refresh_token ?? hashParams.get("refresh_token");
        const code = params.code ?? searchParams?.get("code");

        if (accessToken && refreshToken) {
          const { error: sessionError } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          if (sessionError) throw sessionError;
        } else if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        } else {
          const { data } = await supabase.auth.getSession();
          if (!data.session) throw new Error("No valid Supabase session was returned by the email link.");
        }

        const preferences = await loadAdemolaPreferences();
        await syncOwnerProfile(preferences);
        setStatus("success");
        setTimeout(() => router.replace("/(tabs)" as never), 700);
      } catch (error) {
        setStatus("error");
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to complete authentication",
        );
      }
    };

    handleCallback();
  }, [params.access_token, params.code, params.error, params.error_description, params.refresh_token, router]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom", "left", "right"]}>
      <View style={styles.container}>
        {status === "processing" && (
          <>
            <ActivityIndicator size="large" />
            <Text style={styles.copy}>Completing secure owner authentication...</Text>
          </>
        )}
        {status === "success" && (
          <>
            <Text style={styles.copy}>Owner authentication successful. Redirecting to Ademola...</Text>
          </>
        )}
        {status === "error" && (
          <>
            <Text style={styles.errorTitle}>Authentication failed</Text>
            <Text style={styles.copy}>{errorMessage}</Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#070A0F" },
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 28 },
  copy: { color: "#EAF7FF", fontSize: 15, lineHeight: 22, textAlign: "center" },
  errorTitle: { color: "#FF4D6D", fontSize: 20, fontWeight: "800" },
});
