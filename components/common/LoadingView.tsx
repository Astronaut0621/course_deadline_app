import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

type LoadingViewProps = {
  label?: string;
};

export function LoadingView({ label = "Loading..." }: LoadingViewProps) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#111827" />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#F3F4F6",
    padding: 16,
  },
  label: {
    fontSize: 14,
    color: "#374151",
  },
});
