import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { DrivingScreen } from "./src/screens/DrivingScreen";
import { MapScreen } from "./src/screens/MapScreen";
import { LogScreen } from "./src/screens/LogScreen";
import { InfoScreen } from "./src/screens/InfoScreen";
import { Onboarding } from "./src/screens/Onboarding";
import { AppStateProvider, useAppState } from "./src/state/AppStateContext";
import { theme } from "./src/theme";

// Web-only reset: react-native-web needs the document root to fill the viewport
// and clip horizontal overflow, otherwise flex rows (e.g. the tab bar) can
// overflow and shift content off-screen.
if (Platform.OS === "web" && typeof document !== "undefined") {
  const id = "scnz-web-reset";
  if (!document.getElementById(id)) {
    const style = document.createElement("style");
    style.id = id;
    style.textContent =
      "html,body,#root{margin:0;padding:0;width:100%;max-width:100vw;overflow-x:hidden;height:100%;}";
    document.head.appendChild(style);
  }
}

type Tab = "Driving" | "Map" | "Log" | "Info";
const TABS: Tab[] = ["Driving", "Map", "Log", "Info"];

function Shell(): React.JSX.Element {
  const { snap, completeOnboarding } = useAppState();
  const [tab, setTab] = React.useState<Tab>("Driving");

  if (!snap.onboarded) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar style="light" />
        <View style={styles.frame}>
          <Onboarding onDone={completeOnboarding} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.frame}>
        <View style={styles.content}>
          {tab === "Driving" && <DrivingScreen />}
          {tab === "Map" && <MapScreen />}
          {tab === "Log" && <LogScreen />}
          {tab === "Info" && <InfoScreen />}
        </View>
        <View style={styles.tabBar}>
          {TABS.map((t) => (
            <Pressable key={t} style={styles.tab} onPress={() => setTab(t)}>
              <Text
                numberOfLines={1}
                style={[styles.tabText, tab === t && styles.tabTextActive]}
              >
                {t}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <AppStateProvider>
        <Shell />
      </AppStateProvider>
    </SafeAreaProvider>
  );
}

const isWeb = Platform.OS === "web";

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: "100%",
    maxWidth: "100%",
    backgroundColor: theme.bg,
    alignItems: isWeb ? "center" : "stretch",
    overflow: "hidden",
  },
  frame: {
    flex: 1,
    width: "100%",
    maxWidth: isWeb ? 440 : "100%",
    overflow: "hidden",
  },
  content: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#222a44",
    backgroundColor: theme.panel,
  },
  tab: { flex: 1, minWidth: 0, paddingVertical: 14, alignItems: "center" },
  tabText: { color: theme.muted, fontWeight: "600", fontSize: 13 },
  tabTextActive: { color: theme.accent },
});
