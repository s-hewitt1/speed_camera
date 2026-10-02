import React, { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import * as Speech from "expo-speech";
import {
  LIVE_BACKEND_ENABLED,
  MATAKANA_CORRIDOR,
  type TrackSample,
} from "@speed-camera-nz/core";

import { Speedometer } from "../components/Speedometer";
import { STATIC_ARTIFACT } from "../data/loadArtifact";
import { buildDrivingView } from "../driving/drivingModel";
import { useAppState } from "../state/AppStateContext";
import { theme } from "../theme";

// Scripted Matakana drive used to demo live coaching in the web preview and
// dev client. Production uses LocationProvider + map-matched distance.
const DEMO_SAMPLES: TrackSample[] = Array.from({ length: 20 }, (_, i) => {
  const tSec = i * 12;
  const distanceM = Math.min(4889, i * 275);
  return { tSec, distanceM, speedMps: 25, horizontalAccuracyM: 6 };
});

function speakSafely(text: string): void {
  try {
    Speech.speak(text, { language: "en-NZ" });
  } catch {
    /* web / simulator without a speech engine */
  }
}

export function DrivingScreen(): React.JSX.Element {
  const { snap } = useAppState();
  const [index, setIndex] = useState(0);
  const lastCue = useRef<string>("");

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
    baseBufferKmh: snap.settings.bufferKmh,
    assets: STATIC_ARTIFACT.assets,
    alertDistanceM: snap.settings.alertDistanceM,
    directionFilter: snap.settings.directionFilter,
    driverPosition: MATAKANA_CORRIDOR.entry,
    driverBearingDeg: 1,
  });

  useEffect(() => {
    if (!snap.settings.voiceEnabled || !view.voiceCue) return;
    if (view.voiceCue === lastCue.current) return;
    lastCue.current = view.voiceCue;
    speakSafely(view.voiceCue);
  }, [view.voiceCue, snap.settings.voiceEnabled]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.kicker}>Driving</Text>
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
          {view.remainingLabel ? (
            <Text style={styles.remaining}>Remaining {view.remainingLabel}</Text>
          ) : null}
          {view.message && <Text style={styles.message}>{view.message}</Text>}
          <Text style={styles.signal}>GPS: {view.signalLabel}</Text>
        </View>
      )}

      {view.nearby.length > 0 && (
        <View style={styles.nearbyCard}>
          <Text style={styles.nearbyTitle}>Within alert range</Text>
          {view.nearby.map((a) => (
            <View key={a.id} style={styles.nearbyRow}>
              <Text style={styles.nearbyName} numberOfLines={1}>
                {a.title}
              </Text>
              <Text style={styles.nearbyDist}>{a.distanceLabel}</Text>
            </View>
          ))}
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
      <Text numberOfLines={1} style={styles.metricK}>
        {k}
      </Text>
      <Text numberOfLines={1} style={styles.metricV}>
        {v}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, alignItems: "stretch", paddingBottom: 40 },
  kicker: { color: theme.muted, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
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
  remaining: { color: theme.accent2, marginTop: 10, fontWeight: "600" },
  message: { color: theme.warn, marginTop: 10 },
  signal: { color: theme.muted, marginTop: 8, fontSize: 12 },
  nearbyCard: {
    backgroundColor: theme.panel,
    borderRadius: theme.radius,
    padding: 16,
    marginTop: 16,
  },
  nearbyTitle: { color: theme.text, fontWeight: "700", marginBottom: 8 },
  nearbyRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, gap: 8 },
  nearbyName: { color: theme.muted, flex: 1 },
  nearbyDist: { color: theme.accent2, fontWeight: "700" },
  comingSoon: { color: theme.muted, textAlign: "center", marginTop: 24 },
});
