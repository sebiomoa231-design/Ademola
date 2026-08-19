import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol } from "@/components/ui/icon-symbol";

export default function AdemolaTabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 8);
  const tabBarHeight = 62 + bottomPadding;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: "#28E7FF",
        tabBarInactiveTintColor: "#6E839C",
        tabBarStyle: {
          height: tabBarHeight,
          paddingTop: 8,
          paddingBottom: bottomPadding,
          borderTopColor: "#203147",
          borderTopWidth: 1,
          backgroundColor: "#090E16",
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Core", tabBarIcon: ({ color }) => <IconSymbol size={22} name="house.fill" color={color} /> }} />
      <Tabs.Screen name="workspace" options={{ title: "Work", tabBarIcon: ({ color }) => <IconSymbol size={22} name="checklist" color={color} /> }} />
      <Tabs.Screen name="capabilities" options={{ title: "Orbit", tabBarIcon: ({ color }) => <IconSymbol size={22} name="circle.grid.2x2.fill" color={color} /> }} />
      <Tabs.Screen name="library" options={{ title: "Library", tabBarIcon: ({ color }) => <IconSymbol size={22} name="waveform" color={color} /> }} />
      <Tabs.Screen name="settings" options={{ title: "Control", tabBarIcon: ({ color }) => <IconSymbol size={22} name="slider.horizontal.3" color={color} /> }} />
    </Tabs>
  );
}
