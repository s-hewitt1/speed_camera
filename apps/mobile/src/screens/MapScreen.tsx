import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Attribution } from "../components/Attribution";
import { theme } from "../theme";

/**
 * Map tab placeholder. Production renders MapLibre with the self-hosted PMTiles
 * basemap and an offline-pack download manager (Plan A §8, §13.2).
 */
export function MapScreen(): React.JSX.Element {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Map</Text>
      <Text style={styles.body}>
        Nationwide cameras, average-speed corridors and EV chargers on a self-hosted
        PMTiles basemap — no paid tile key, works offline.
      </Text>
      <Attribution />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: "center" },
  title: { color: theme.text, fontSize: 24, fontWeight: "800", marginBottom: 8 },
  body: { color: theme.muted },
});
