import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { PRODUCT } from "@speed-camera-nz/core";

import { theme } from "../theme";

interface Props {
  onDone: () => void;
}

/** First-run consent + purpose strings (Plan A §11 consent flow). */
export function Onboarding({ onDone }: Props): React.JSX.Element {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{PRODUCT.displayName}</Text>
      <Text style={styles.lead}>
        Live average-speed coaching plus every fixed and red-light camera in NZ.
      </Text>
      <Text style={styles.body}>
        We use your location only while the app is open, on this device, to coach your
        speed and alert you to cameras. It is a driver aid, not a guarantee — always obey
        posted limits.
      </Text>
      <Pressable style={styles.button} onPress={onDone} accessibilityRole="button">
        <Text style={styles.buttonText}>Allow location &amp; continue</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center" },
  title: { color: theme.text, fontSize: 32, fontWeight: "800", marginBottom: 12 },
  lead: { color: theme.accent, fontSize: 18, marginBottom: 16 },
  body: { color: theme.muted, lineHeight: 22, marginBottom: 32 },
  button: {
    backgroundColor: theme.accent,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  buttonText: { color: "#0b1020", fontWeight: "800", fontSize: 16 },
});
