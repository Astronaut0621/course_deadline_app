import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatDueAt, getRemainingText } from "../../utils/task-date";

type DeadlineTextProps = {
  dueAt: string;
};

export function DeadlineText({ dueAt }: DeadlineTextProps) {
  const remaining = getRemainingText(dueAt) || "截止时间不可用";
  const formatted = formatDueAt(dueAt) || dueAt;
  const isOverdue = remaining.startsWith("已逾期");
  return (
    <View style={styles.container}>
      <Text style={[styles.remaining, isOverdue ? styles.overdue : null]}>{remaining}</Text>
      <Text style={styles.dueAt}>{formatted}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 2,
  },
  remaining: {
    fontSize: 13,
    color: "#111827",
    fontWeight: "600",
  },
  overdue: {
    color: "#B91C1C",
  },
  dueAt: {
    fontSize: 12,
    color: "#6B7280",
  },
});
