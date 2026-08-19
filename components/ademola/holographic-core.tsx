import { useEffect, useMemo, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import { type AssistantMode, MODE_COPY } from "@/lib/ademola";

type HolographicCoreProps = {
  mode: AssistantMode;
  reducedMotion?: boolean;
  onPress?: () => void;
};

export function HolographicCore({ mode, reducedMotion = false, onPress }: HolographicCoreProps) {
  const rotation = useRef(new Animated.Value(0)).current;
  const counterRotation = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.94)).current;
  const config = MODE_COPY[mode];

  useEffect(() => {
    if (reducedMotion) {
      rotation.stopAnimation();
      counterRotation.stopAnimation();
      pulse.stopAnimation();
      return;
    }

    const rotationDurations: Partial<Record<AssistantMode, number>> = {
      thinking: 2800,
      processing: 2800,
      generating: 2800,
      saving: 3800,
      downloading: 3800,
      uploading: 3800,
      synchronizing: 3800,
      listening: 4200,
    };
    const pulseTargets: Partial<Record<AssistantMode, number>> = { speaking: 1.08, listening: 1.035, completed: 1.055 };
    const pulseDurations: Partial<Record<AssistantMode, number>> = { speaking: 280, saving: 540, synchronizing: 540 };
    const duration = rotationDurations[mode] ?? 7600;
    const pulseTarget = pulseTargets[mode] ?? 1;
    const pulseDuration = pulseDurations[mode] ?? 900;
    const pulseReturnDuration = mode === "speaking" ? 320 : mode === "saving" || mode === "synchronizing" ? 620 : 1100;
    const rotationLoop = Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration, useNativeDriver: true }),
    );
    const reverseLoop = Animated.loop(
      Animated.timing(counterRotation, { toValue: 1, duration: duration * 1.35, useNativeDriver: true }),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: pulseTarget,
          duration: pulseDuration,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.94,
          duration: pulseReturnDuration,
          useNativeDriver: true,
        }),
      ]),
    );

    rotationLoop.start();
    reverseLoop.start();
    pulseLoop.start();
    return () => {
      rotationLoop.stop();
      reverseLoop.stop();
      pulseLoop.stop();
    };
  }, [counterRotation, mode, pulse, reducedMotion, rotation]);

  const rotate = useMemo(
    () => rotation.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }),
    [rotation],
  );
  const rotateReverse = useMemo(
    () => counterRotation.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-360deg"] }),
    [counterRotation],
  );

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}>
      <View accessibilityLabel={`Ademola ${config.label.toLowerCase()} state`} style={styles.stage}>
        <Animated.View style={[styles.outerOrbit, { borderColor: `${config.color}45`, transform: [{ rotate }] }]} />
        <Animated.View
          style={[styles.middleOrbit, { borderColor: `${config.color}88`, transform: [{ rotate: rotateReverse }] }]}
        />
        <Animated.View style={[styles.energyField, { borderColor: `${config.color}32`, transform: [{ scale: pulse }] }]} />
        <Animated.View style={[styles.coreGlow, { backgroundColor: `${config.color}2B`, transform: [{ scale: pulse }] }]}>
          <View style={[styles.core, { borderColor: config.color }]}>
            <View style={[styles.coreHighlight, { backgroundColor: `${config.color}D1` }]} />
          </View>
        </Animated.View>
        <View style={[styles.stateLine, { backgroundColor: config.color }]} />
        <View style={styles.copyWrap}>
          <Text style={[styles.modeText, { color: config.color }]}>{config.label}</Text>
          <Text style={styles.detailText}>{config.detail}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: { alignSelf: "center" },
  pressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  stage: { width: 286, height: 330, alignItems: "center", justifyContent: "center" },
  outerOrbit: { position: "absolute", width: 270, height: 134, borderWidth: 1, borderRadius: 999, transform: [{ rotateX: "63deg" }] },
  middleOrbit: { position: "absolute", width: 226, height: 226, borderWidth: 1, borderRadius: 999, opacity: 0.86 },
  energyField: { position: "absolute", width: 188, height: 188, borderWidth: 1, borderRadius: 999 },
  coreGlow: { width: 146, height: 146, borderRadius: 999, alignItems: "center", justifyContent: "center", shadowColor: "#28E7FF", shadowOpacity: 0.4, shadowRadius: 32, elevation: 16 },
  core: { width: 110, height: 110, borderRadius: 999, borderWidth: 1.6, backgroundColor: "#0A1421", overflow: "hidden", alignItems: "center", justifyContent: "center" },
  coreHighlight: { width: 58, height: 58, borderRadius: 999, opacity: 0.42 },
  stateLine: { position: "absolute", width: 90, height: 2, bottom: 47, borderRadius: 10 },
  copyWrap: { position: "absolute", bottom: 3, alignItems: "center" },
  modeText: { fontSize: 11, fontWeight: "800", letterSpacing: 2.2 },
  detailText: { color: "#9FB3C8", fontSize: 12, marginTop: 5 },
});
