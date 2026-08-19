import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

type SectionCardProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  accent?: string;
  children?: ReactNode;
};

export function SectionCard({ eyebrow, title, description, accent = "#28E7FF", children }: SectionCardProps) {
  return (
    <View style={styles.card}>
      <View style={[styles.accent, { backgroundColor: accent }]} />
      {eyebrow ? <Text style={[styles.eyebrow, { color: accent }]}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {children ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#0D1420", borderColor: "#223247", borderWidth: 1, borderRadius: 24, padding: 18, overflow: "hidden" },
  accent: { height: 2, width: 54, borderRadius: 999, marginBottom: 14 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.7, marginBottom: 7 },
  title: { color: "#EAF7FF", fontSize: 18, fontWeight: "700", letterSpacing: -0.2 },
  description: { color: "#9FB3C8", fontSize: 13, lineHeight: 19, marginTop: 7 },
  content: { marginTop: 16 },
});
