import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useAppState } from "../state/AppStateContext";
import { summariseTrips } from "../state/models";
import { theme } from "../theme";

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-NZ", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/** Trip log tab. Trips stay on-device by default (Plan A §13.3, §11). */
export function LogScreen(): React.JSX.Element {
  const { snap, removeTrip, clearTrips } = useAppState();
  const stats = summariseTrips(snap.trips);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Trips</Text>
      <Text style={styles.lead}>Stored on this device. Never uploaded unless you opt in.</Text>

      <View style={styles.stats}>
        <Stat k="Trips" v={String(stats.tripCount)} />
        <Stat k="Distance" v={`${stats.totalDistanceKm} km`} />
        <Stat k="Avoided*" v={String(stats.potentialTicketsAvoided)} />
      </View>
      <Text style={styles.fine}>* Potential tickets avoided — not a guarantee.</Text>

      {snap.trips.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No trips yet</Text>
          <Text style={styles.body}>
            Completed drives appear here with cameras passed, zones driven, and a compliance
            summary.
          </Text>
        </View>
      ) : (
        snap.trips.map((trip) => (
          <View key={trip.id} style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardWhen}>{formatWhen(trip.startedAtIso)}</Text>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: trip.compliant ? "rgba(74,222,128,0.15)" : "rgba(248,113,113,0.15)" },
                ]}
              >
                <Text
                  style={[styles.badgeText, { color: trip.compliant ? theme.accent : theme.danger }]}
                >
                  {trip.compliant ? "Compliant" : "Over"}
                </Text>
              </View>
            </View>
            <Text style={styles.cardTitle}>{trip.zonesEncountered.join(", ") || "Open road"}</Text>
            <Text style={styles.body}>
              {(trip.distanceM / 1000).toFixed(1)} km · avg {trip.avgSpeedKmh} km/h · max{" "}
              {trip.maxSpeedKmh} km/h
            </Text>
            <Text style={styles.body}>Cameras passed: {trip.camerasPassed.join("; ")}</Text>
            <Text style={styles.body}>
              Potential tickets avoided: {trip.potentialTicketsAvoided}
            </Text>
            <Pressable onPress={() => removeTrip(trip.id)} style={styles.delete}>
              <Text style={styles.deleteText}>Delete trip</Text>
            </Pressable>
          </View>
        ))
      )}

      {snap.trips.length > 0 && (
        <Pressable onPress={clearTrips} style={styles.clearAll}>
          <Text style={styles.clearAllText}>Delete all on-device trips</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function Stat({ k, v }: { k: string; v: string }): React.JSX.Element {
  return (
    <View style={styles.stat}>
      <Text style={styles.statK}>{k}</Text>
      <Text style={styles.statV}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  title: { color: theme.text, fontSize: 24, fontWeight: "800" },
  lead: { color: theme.muted, marginTop: 4, marginBottom: 16 },
  stats: { flexDirection: "row", gap: 8, marginBottom: 6 },
  stat: {
    flex: 1,
    backgroundColor: theme.panel,
    borderRadius: 16,
    padding: 12,
  },
  statK: { color: theme.muted, fontSize: 11, textTransform: "uppercase" },
  statV: { color: theme.text, fontSize: 20, fontWeight: "800", marginTop: 4 },
  fine: { color: theme.muted, fontSize: 11, marginBottom: 16 },
  empty: {
    backgroundColor: theme.panel,
    borderRadius: theme.radius,
    padding: 20,
  },
  emptyTitle: { color: theme.text, fontWeight: "800", fontSize: 16, marginBottom: 6 },
  card: {
    backgroundColor: theme.panel,
    borderRadius: theme.radius,
    padding: 16,
    marginBottom: 12,
  },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardWhen: { color: theme.muted, fontSize: 12 },
  cardTitle: { color: theme.text, fontSize: 16, fontWeight: "800", marginTop: 6 },
  body: { color: theme.muted, marginTop: 6, lineHeight: 20 },
  badge: { borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 },
  badgeText: { fontWeight: "800", fontSize: 11 },
  delete: { marginTop: 12, alignSelf: "flex-start" },
  deleteText: { color: theme.danger, fontWeight: "700" },
  clearAll: { marginTop: 8, alignItems: "center", padding: 12 },
  clearAllText: { color: theme.muted, fontWeight: "700" },
});
