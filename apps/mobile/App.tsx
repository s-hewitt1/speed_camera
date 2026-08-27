import React, { useState } from "react";
import { Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";

// Web-only reset: react-native-web needs the document root to fill the viewport
// and clip horizontal overflow, otherwise flex rows (e.g. the tab bar) can
// overflow and shift content off-screen.
if (Platform.OS === "web" && typeof document !== "undefined") {
  const id = "scnz-web-reset";
  if (!document.getElementById(id)) {
    const style = document.createElement("style");
    style.id = id;
    style.textContent =
      "html,body,#root{margin:0;padding:0;width:100%;max-width:100vw;overflow-x:hidden;}";
    document.head.appendChild(style);
  }
}

import { DrivingScreen } from "./src/screens/DrivingScreen";
import { MapScreen } from "./src/screens/MapScreen";
import { LogScreen } from "./src/screens/LogScreen";
import { InfoScreen } from "./src/screens/InfoScreen";
import { Onboarding } from "./src/screens/Onboarding";
import { theme } from "./src/theme";

type Tab = "Driving" | "Map" | "Log" | "Info";
const TABS: Tab[] = ["Driving", "Map", "Log", "Info"];

export default function App(): React.JSX.Element {
  const [onboarded, setOnboarded] = useState(false);
  const [tab, setTab] = useState<Tab>("Driving");

  if (!onboarded) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar style="light" />
        <Onboarding onDone={() => setOnboarded(true)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.content}>
        {tab === "Driving" && <DrivingScreen />}
        {tab === "Map" && <MapScreen />}
        {tab === "Log" && <LogScreen />}
        {tab === "Info" && <InfoScreen />}
      </View>
      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <Pressable key={t} style={styles.tab} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: "100%", maxWidth: "100%", backgroundColor: theme.bg },
  content: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#222a44",
    backgroundColor: theme.panel,
  },
  tab: { flex: 1, paddingVertical: 14, alignItems: "center" },
  tabText: { color: theme.muted, fontWeight: "600" },
  tabTextActive: { color: theme.accent },
});
