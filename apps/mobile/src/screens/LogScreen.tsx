import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { theme } from "../theme";

/** Trip log tab. Trips are stored on-device by default (Plan A §13.3, §11). */
export function LogScreen(): React.JSX.Element {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Trips</Text>
      <Text style={styles.body}>
        Your trips stay on this device by default: cameras passed, zones driven,
        compliance summary and potential tickets avoided.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: "center" },
  title: { color: theme.text, fontSize: 24, fontWeight: "800", marginBottom: 8 },
  body: { color: theme.muted },
});
