import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { DEFAULT_SAFETY_BUFFER_KMH, PRODUCT, SAFETY_BUFFERS_KMH } from "@speed-camera-nz/core";

import { Attribution } from "../components/Attribution";
import { theme } from "../theme";

/** Settings / help / privacy tab (Plan A §13.4). */
export function InfoScreen(): React.JSX.Element {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Info &amp; Settings</Text>

      <Section title="Safety buffer">
        <Text style={styles.body}>
          Target {DEFAULT_SAFETY_BUFFER_KMH} km/h under the limit by default. Options:{" "}
          {SAFETY_BUFFERS_KMH.join(" / ")} km/h. We warn if you pick 0.
        </Text>
      </Section>

      <Section title="How average-speed coaching works">
        <Text style={styles.body}>
          Point-to-point cameras time you between two points. We track distance and
          elapsed time to show the fastest average you can still legally hold — and say so
          honestly when GPS confidence is too low.
        </Text>
      </Section>

      <Section title="Privacy">
        <Text style={styles.body}>
          On-device-first. Anonymous by default. {PRODUCT.operatorLegalName} is the
          accountable party under the NZ Privacy Act 2020.
        </Text>
      </Section>

      <Attribution />
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  title: { color: theme.text, fontSize: 24, fontWeight: "800", marginBottom: 16 },
  section: { marginBottom: 20 },
  sectionTitle: { color: theme.accent, fontSize: 16, fontWeight: "700", marginBottom: 6 },
  body: { color: theme.muted, lineHeight: 20 },
});
