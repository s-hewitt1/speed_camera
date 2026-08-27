import React, { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import * as Speech from "expo-speech";
import {
  LIVE_BACKEND_ENABLED,
  MATAKANA_CORRIDOR,
  type TrackSample,
} from "@speed-camera-nz/core";

import { Speedometer } from "../components/Speedometer";
import { buildDrivingView } from "../driving/drivingModel";
import { theme } from "../theme";

// A short scripted drive of the Matakana corridor used to demo live coaching
// in the dev client (real fixes come from the LocationProvider in production).
const DEMO_SAMPLES: TrackSample[] = Array.from({ length: 20 }, (_, i) => {
  const tSec = i * 12;
  // Drive a touch fast early, forcing an EASE OFF, then settle.
  const distanceM = Math.min(4889, i * 275);
  return { tSec, distanceM, speedMps: 25, horizontalAccuracyM: 6 };
});

export function DrivingScreen(): React.JSX.Element {
  const [index, setIndex] = useState(0);
  const lastStatus = useRef<string>("");

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % DEMO_SAMPLES.length);
    }, 1500);
    return () => clearInterval(id);
  }, []);

  const sample = DEMO_SAMPLES[index]!;
  const view = buildDrivingView({
    currentSpeedKmh: sample.speedMps * 3.6,
    corridor: MATAKANA_CORRIDOR,
    sample,
    baseBufferKmh: 3,
  });

  useEffect(() => {
    if (view.voiceCue && view.statusLabel !== lastStatus.current) {
      Speech.speak(view.voiceCue);
    }
    lastStatus.current = view.statusLabel;
  }, [view.statusLabel, view.voiceCue]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Speedometer speedKmh={view.currentSpeedKmh} limitKmh={view.result?.currentLimitKmh} />

      {view.inZone && (
        <View style={styles.zoneCard}>
          <Text style={styles.zoneTitle}>{MATAKANA_CORRIDOR.directionLabel}</Text>
          <View style={styles.row}>
            <Metric k="Average" v={view.avgLabel} />
            <Metric k="Max avg" v={view.targetLabel} />
            <Metric k="Limit" v={view.limitLabel} />
          </View>
          <View style={[styles.statusPill, { backgroundColor: view.statusColor }]}>
            <Text style={styles.statusText}>{view.statusLabel}</Text>
          </View>
          {view.message && <Text style={styles.message}>{view.message}</Text>}
          <Text style={styles.signal}>GPS: {view.signalLabel}</Text>
        </View>
      )}

      {!LIVE_BACKEND_ENABLED && (
        <Text style={styles.comingSoon}>Crowd reporting — coming soon</Text>
      )}
    </ScrollView>
  );
}

function Metric({ k, v }: { k: string; v: string }): React.JSX.Element {
  return (
    <View style={styles.metric}>
      <Text numberOfLines={1} style={styles.metricK}>{k}</Text>
      <Text numberOfLines={1} style={styles.metricV}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, alignItems: "stretch" },
  zoneCard: {
    backgroundColor: theme.panel,
    borderRadius: theme.radius,
    padding: 20,
    marginTop: 8,
  },
  zoneTitle: { color: theme.text, fontSize: 18, fontWeight: "700", marginBottom: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  metric: { flex: 1, minWidth: 0 },
  metricK: { color: theme.muted, fontSize: 11, textTransform: "uppercase" },
  metricV: { color: theme.text, fontSize: 22, fontWeight: "800" },
  statusPill: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  statusText: { color: "#0b1020", fontWeight: "800" },
  message: { color: theme.warn, marginTop: 10 },
  signal: { color: theme.muted, marginTop: 8, fontSize: 12 },
  comingSoon: { color: theme.muted, textAlign: "center", marginTop: 24 },
});
