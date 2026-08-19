import { useRouter } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { SectionCard } from "@/components/ademola/section-card";
import { CAPABILITIES, capabilityStatusLabel, type Capability } from "@/lib/ademola";
import { haptic } from "@/lib/haptics";

export default function CapabilitiesScreen() {
  const router = useRouter();

  const openCapability = (capability: Capability) => {
    haptic.selection();
    if (capability.id === "voice" || capability.id === "memory" || capability.id === "files") {
      router.push("/(tabs)/library" as never);
    }
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={CAPABILITIES}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.eyebrow}>ADEMOLA / CAPABILITY ORBIT</Text>
          <Text style={styles.title}>Capabilities with clear boundaries.</Text>
          <Text style={styles.subtitle}>
            A ready state means the mobile interface and persistence path are in place. Provider execution remains server-side.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => openCapability(item)} style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}>
          <SectionCard eyebrow={capabilityStatusLabel(item.status).toUpperCase()} title={item.title} description={item.description} accent={item.color}>
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {item.status === "configured" ? "OPEN WORKSPACE" : "PREPARE BACKEND CONTRACT"}
              </Text>
              <Text style={[styles.arrow, { color: item.color }]}>→</Text>
            </View>
          </SectionCard>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#070A0F" },
  content: { padding: 20, paddingBottom: 120, gap: 12 },
  header: { marginBottom: 8 },
  eyebrow: { color: "#28E7FF", fontSize: 10, fontWeight: "800", letterSpacing: 1.8 },
  title: { color: "#EAF7FF", fontSize: 28, lineHeight: 34, letterSpacing: -0.9, fontWeight: "800", marginTop: 10 },
  subtitle: { color: "#9FB3C8", fontSize: 14, lineHeight: 21, marginTop: 10 },
  pressable: { marginBottom: 12 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 1 },
  footerText: { color: "#9FB3C8", fontSize: 10, letterSpacing: 1, fontWeight: "800" },
  arrow: { fontSize: 22, fontWeight: "300" },
});
