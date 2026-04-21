import React from "react";
import { StyleSheet, Text, View } from "react-native";

export function LoginHeader() {
  return (
    <View style={styles.container}>
      <Text style={styles.brand}>Deadline Mate</Text>
      <Text style={styles.title}>登录账号</Text>
      <Text style={styles.description}>登录后即可同步你的学业任务与截止时间管理。</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  brand: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: "#4B5563",
  },
});
