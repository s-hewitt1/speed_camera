import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { theme } from "../theme";

interface Props {
  speedKmh: number;
  limitKmh?: number | null;
}

/**
 * Phase-1 speedometer. Rendered with React Native primitives for portability;
 * the production build swaps in a react-native-skia GPU gauge (see docs/ASSUMPTIONS.md).
 */
export function Speedometer({ speedKmh, limitKmh }: Props): React.JSX.Element {
  const over = limitKmh != null && speedKmh > limitKmh;
  return (
    <View style={styles.wrap}>
      <View style={[styles.dial, over && styles.dialOver]}>
        <Text style={styles.speed}>{Math.round(speedKmh)}</Text>
        <Text style={styles.unit}>km/h</Text>
      </View>
      {limitKmh != null && (
        <View style={styles.limit}>
          <Text style={styles.limitText}>{limitKmh}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", marginVertical: 16 },
  dial: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 10,
    borderColor: theme.accent2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.panel,
  },
  dialOver: { borderColor: theme.danger },
  speed: { fontSize: 72, fontWeight: "800", color: theme.text },
  unit: { fontSize: 16, color: theme.muted, marginTop: -6 },
  limit: {
    marginTop: 14,
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 5,
    borderColor: theme.danger,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  limitText: { fontSize: 22, fontWeight: "800", color: "#000" },
});
