import React from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  LIVE_BACKEND_ENABLED,
  PRODUCT,
  PUBLIC_SITE,
  SAFETY_BUFFERS_KMH,
} from "@speed-camera-nz/core";

import { Attribution } from "../components/Attribution";
import { useAppState } from "../state/AppStateContext";
import { isZeroBuffer, type SafetyBufferKmh } from "../state/models";
import { theme } from "../theme";

/** Settings / help / privacy tab (Plan A §13.4). */
export function InfoScreen(): React.JSX.Element {
  const { snap, setBuffer, setAlertDistance, patchSettings, setUnits, resetAllData } =
    useAppState();
  const { settings } = snap;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Info & Settings</Text>

      <Section title="Safety buffer">
        <Text style={styles.body}>
          Target under the posted limit. Default 3 km/h. We warn if you pick 0.
        </Text>
        <View style={styles.row}>
          {SAFETY_BUFFERS_KMH.map((b) => (
            <Pressable
              key={b}
              onPress={() => setBuffer(b as SafetyBufferKmh)}
              style={[styles.pill, settings.bufferKmh === b && styles.pillOn]}
            >
              <Text style={[styles.pillText, settings.bufferKmh === b && styles.pillTextOn]}>
                {b}
              </Text>
            </Pressable>
          ))}
        </View>
        {isZeroBuffer(settings.bufferKmh) && (
          <Text style={styles.warn}>0 km/h buffer — GPS slop is not absorbed. Not recommended.</Text>
        )}
      </Section>

      <Section title="Alert distance">
        <Text style={styles.body}>{settings.alertDistanceM} m (200 m–2 km)</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => setAlertDistance(settings.alertDistanceM - 100)}
            style={styles.pill}
          >
            <Text style={styles.pillText}>−100 m</Text>
          </Pressable>
          <Pressable
            onPress={() => setAlertDistance(settings.alertDistanceM + 100)}
            style={styles.pill}
          >
            <Text style={styles.pillText}>+100 m</Text>
          </Pressable>
        </View>
      </Section>

      <Section title="Voice & units">
        <Toggle
          label="Voice alerts"
          on={settings.voiceEnabled}
          onPress={() => patchSettings({ voiceEnabled: !settings.voiceEnabled })}
        />
        <Toggle
          label="Direction filter"
          on={settings.directionFilter}
          onPress={() => patchSettings({ directionFilter: !settings.directionFilter })}
        />
        <View style={styles.row}>
          <Pressable
            onPress={() => setUnits("kmh")}
            style={[styles.pill, settings.units === "kmh" && styles.pillOn]}
          >
            <Text style={[styles.pillText, settings.units === "kmh" && styles.pillTextOn]}>
              km/h
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setUnits("mph")}
            style={[styles.pill, settings.units === "mph" && styles.pillOn]}
          >
            <Text style={[styles.pillText, settings.units === "mph" && styles.pillTextOn]}>
              mph
            </Text>
          </Pressable>
        </View>
      </Section>

      <Section title="How average-speed coaching works">
        <Text style={styles.body}>
          Point-to-point cameras time you between two points. We track map-matched distance and
          elapsed time to show the fastest average you can still legally hold — and say so honestly
          when GPS confidence is too low.
        </Text>
      </Section>

      <Section title="Account / Pro">
        <Text style={styles.body}>
          {LIVE_BACKEND_ENABLED
            ? "Sign-in and Pro entitlements are available."
            : "Optional sign-in, Pro (RevenueCat) and the tip jar ship in Phase 2. Free core stays free."}
        </Text>
      </Section>

      <Section title="Privacy">
        <Text style={styles.body}>
          On-device-first. Anonymous by default. {PRODUCT.operatorLegalName} is the accountable
          party under the NZ Privacy Act 2020.
        </Text>
        <Toggle
          label="Anonymised telemetry (off by default)"
          on={settings.telemetryOptIn}
          onPress={() => patchSettings({ telemetryOptIn: !settings.telemetryOptIn })}
        />
        <Pressable onPress={resetAllData} style={styles.dangerBtn}>
          <Text style={styles.dangerText}>Delete on-device data & reset</Text>
        </Pressable>
        <Pressable onPress={() => Linking.openURL(PUBLIC_SITE.privacyUrl)}>
          <Text style={styles.link}>
            Privacy policy{PUBLIC_SITE.isPlaceholder ? " (REPLACE-ME host — see docs/SETUP.md)" : ""}
          </Text>
        </Pressable>
        <Pressable onPress={() => Linking.openURL(PUBLIC_SITE.termsUrl)}>
          <Text style={styles.link}>Terms & disclaimer</Text>
        </Pressable>
      </Section>

      <Text style={styles.disclaimer}>
        {PRODUCT.displayName} is a driver aid, not a guarantee. Always obey posted limits.
      </Text>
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

function Toggle({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable onPress={onPress} style={styles.toggleRow}>
      <Text style={styles.body}>{label}</Text>
      <View style={[styles.toggle, on && styles.toggleOn]}>
        <Text style={[styles.toggleText, on && styles.pillTextOn]}>{on ? "On" : "Off"}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 48 },
  title: { color: theme.text, fontSize: 24, fontWeight: "800", marginBottom: 16 },
  section: { marginBottom: 22 },
  sectionTitle: { color: theme.accent, fontSize: 16, fontWeight: "700", marginBottom: 6 },
  body: { color: theme.muted, lineHeight: 20 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: "#222a44",
  },
  pillOn: { backgroundColor: theme.accent, borderColor: theme.accent },
  pillText: { color: theme.muted, fontWeight: "700" },
  pillTextOn: { color: "#0b1020" },
  warn: { color: theme.warn, marginTop: 8 },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    gap: 12,
  },
  toggle: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: theme.panel,
    minWidth: 52,
    alignItems: "center",
  },
  toggleOn: { backgroundColor: theme.accent },
  toggleText: { color: theme.muted, fontWeight: "800", fontSize: 12 },
  dangerBtn: { marginTop: 14, alignSelf: "flex-start" },
  dangerText: { color: theme.danger, fontWeight: "700" },
  link: { color: "#38bdf8", marginTop: 10 },
  disclaimer: { color: theme.warn, marginTop: 8, lineHeight: 20 },
});
