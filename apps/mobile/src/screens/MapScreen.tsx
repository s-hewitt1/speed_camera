import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LIVE_BACKEND_ENABLED, type Asset, type AssetType } from "@speed-camera-nz/core";

import { Attribution } from "../components/Attribution";
import { STATIC_ARTIFACT } from "../data/loadArtifact";
import {
  EV_CONNECTORS,
  FILTER_CHIPS,
  assetTypeLabel,
  chipColor,
  filterMapAssets,
  toMapPoints,
  type EvConnector,
} from "../map/mapModel";
import { DEFAULT_PACKS } from "../state/models";
import { useAppState } from "../state/AppStateContext";
import { theme } from "../theme";

/**
 * Phase-1 map. Native MapLibre + self-hosted PMTiles is the on-device path
 * (see docs/ASSUMPTIONS.md); this canvas plots the bundled static artifact so
 * the web preview and tests work without a tile server or native map SDK.
 */
export function MapScreen(): React.JSX.Element {
  const { snap, toggleOfflinePack } = useAppState();
  const [enabled, setEnabled] = useState<Set<AssetType>>(
    () => new Set(FILTER_CHIPS.map((c) => c.type)),
  );
  const [connectors, setConnectors] = useState<Set<EvConnector>>(() => new Set());
  const [selected, setSelected] = useState<Asset | null>(null);

  const visible = useMemo(
    () => filterMapAssets(STATIC_ARTIFACT.assets, enabled, connectors),
    [enabled, connectors],
  );
  const points = useMemo(() => toMapPoints(visible), [visible]);

  function toggleType(type: AssetType): void {
    setEnabled((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  function toggleConnector(c: EvConnector): void {
    setConnectors((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next;
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Map</Text>
      <Text style={styles.subtitle}>
        Static NZ cameras, corridors and EV chargers · artifact {STATIC_ARTIFACT.version}
      </Text>

      <View style={styles.chips}>
        {FILTER_CHIPS.map((chip) => {
          const on = enabled.has(chip.type);
          return (
            <Pressable
              key={chip.type}
              onPress={() => toggleType(chip.type)}
              style={[styles.chip, on && { backgroundColor: chip.color }]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{chip.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {enabled.has("ev_charger") && (
        <View style={styles.chips}>
          {EV_CONNECTORS.map((c) => {
            const on = connectors.has(c);
            return (
              <Pressable
                key={c}
                onPress={() => toggleConnector(c)}
                style={[styles.chip, on && { backgroundColor: "#38bdf8" }]}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{c}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.canvas} accessibilityLabel="New Zealand asset map">
        <View style={styles.islandNorth} />
        <View style={styles.islandSouth} />
        {points.map((p) => (
          <Pressable
            key={p.asset.id}
            onPress={() => setSelected(p.asset)}
            style={[
              styles.dot,
              {
                left: `${p.xPct}%`,
                top: `${p.yPct}%`,
                backgroundColor: chipColor(p.asset.type),
                transform: [{ scale: selected?.id === p.asset.id ? 1.6 : 1 }],
              },
            ]}
            accessibilityLabel={p.asset.roadName ?? p.asset.type}
          />
        ))}
      </View>

      {selected ? (
        <View style={styles.detail}>
          <Text style={styles.detailK}>{assetTypeLabel(selected.type)}</Text>
          <Text style={styles.detailTitle}>{selected.roadName ?? selected.id}</Text>
          <Text style={styles.body}>
            {selected.region}
            {selected.speedLimitKmh != null ? ` · ${selected.speedLimitKmh} km/h` : ""}
            {selected.headingDeg != null ? ` · heading ${Math.round(selected.headingDeg)}°` : ""}
          </Text>
          {!LIVE_BACKEND_ENABLED && (
            <Text style={styles.muted}>Report / confirm — coming in v1.1</Text>
          )}
        </View>
      ) : (
        <Text style={styles.hint}>Tap a marker for detail · {visible.length} shown</Text>
      )}

      <Text style={styles.sectionTitle}>Offline packs</Text>
      {DEFAULT_PACKS.map((pack) => {
        const on = snap.downloadedPackIds.includes(pack.id);
        return (
          <View key={pack.id} style={styles.packRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.packName}>{pack.name}</Text>
              <Text style={styles.muted}>
                {pack.sizeLabel}
                {pack.bundled ? " · fixture data" : ""}
              </Text>
            </View>
            <Pressable
              onPress={() => toggleOfflinePack(pack.id)}
              style={[styles.packBtn, on && styles.packBtnOn]}
            >
              <Text style={[styles.packBtnText, on && styles.chipTextOn]}>
                {on ? "On device" : "Download"}
              </Text>
            </Pressable>
          </View>
        );
      })}

      <Attribution />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  title: { color: theme.text, fontSize: 24, fontWeight: "800" },
  subtitle: { color: theme.muted, marginTop: 4, marginBottom: 12, fontSize: 13 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: "#222a44",
  },
  chipText: { color: theme.muted, fontWeight: "700", fontSize: 12 },
  chipTextOn: { color: "#0b1020" },
  canvas: {
    height: 280,
    borderRadius: theme.radius,
    backgroundColor: "#0e1630",
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.2)",
    overflow: "hidden",
    marginBottom: 12,
  },
  islandNorth: {
    position: "absolute",
    width: "28%",
    height: "38%",
    left: "48%",
    top: "10%",
    backgroundColor: "#1b2340",
    borderRadius: 40,
    transform: [{ rotate: "-18deg" }],
  },
  islandSouth: {
    position: "absolute",
    width: "24%",
    height: "42%",
    left: "40%",
    top: "48%",
    backgroundColor: "#1b2340",
    borderRadius: 36,
    transform: [{ rotate: "12deg" }],
  },
  dot: {
    position: "absolute",
    width: 14,
    height: 14,
    marginLeft: -7,
    marginTop: -7,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#0b1020",
  },
  detail: {
    backgroundColor: theme.panel,
    borderRadius: theme.radius,
    padding: 16,
    marginBottom: 16,
  },
  detailK: { color: theme.accent, fontWeight: "700", textTransform: "uppercase", fontSize: 11 },
  detailTitle: { color: theme.text, fontSize: 18, fontWeight: "800", marginTop: 4 },
  hint: { color: theme.muted, marginBottom: 16 },
  body: { color: theme.muted, marginTop: 4 },
  muted: { color: theme.muted, fontSize: 12, marginTop: 6 },
  sectionTitle: { color: theme.text, fontWeight: "800", fontSize: 16, marginBottom: 8 },
  packRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.panel,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  packName: { color: theme.text, fontWeight: "700" },
  packBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: "#222a44",
  },
  packBtnOn: { backgroundColor: theme.accent },
  packBtnText: { color: theme.text, fontWeight: "700", fontSize: 12 },
});
