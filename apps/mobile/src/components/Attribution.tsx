import React from "react";
import { StyleSheet, Text } from "react-native";
import { PRODUCT } from "@speed-camera-nz/core";

import { theme } from "../theme";

export function Attribution(): React.JSX.Element {
  return (
    <Text style={styles.text}>
      {PRODUCT.attribution} Basemap © OpenStreetMap contributors.
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { color: theme.muted, fontSize: 11, textAlign: "center", marginTop: 12 },
});
