import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { TASK_PRIORITY_LABELS } from "../../constants/task-priority";
import type { TaskPriority } from "../../store/task-store";

type TaskPriorityBadgeProps = {
  priority: TaskPriority;
  muted?: boolean;
};

export function TaskPriorityBadge({ priority, muted = false }: TaskPriorityBadgeProps) {
  const tone = PRIORITY_TONE[priority];
  return (
    <View style={[styles.badge, { borderColor: tone.border, backgroundColor: tone.bg }, muted ? styles.muted : null]}>
      <Text style={[styles.text, { color: tone.text }]}>{TASK_PRIORITY_LABELS[priority]}</Text>
    </View>
  );
}

const PRIORITY_TONE = {
  HIGH: { border: "#FCA5A5", bg: "#FEF2F2", text: "#B91C1C" },
  MEDIUM: { border: "#FCD34D", bg: "#FFFBEB", text: "#92400E" },
  LOW: { border: "#BFDBFE", bg: "#EFF6FF", text: "#1D4ED8" },
} as const;

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  muted: {
    opacity: 0.6,
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
  },
});
