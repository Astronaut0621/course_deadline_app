import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { TASK_STATUS_LABELS } from "../../constants/task-status";
import type { TaskStatus } from "../../store/task-store";

type TaskStatusBadgeProps = {
  status: TaskStatus;
};

export function TaskStatusBadge({ status }: TaskStatusBadgeProps) {
  const label = TASK_STATUS_LABELS[status];
  const isCompleted = status === "COMPLETED";
  return (
    <View style={[styles.badge, isCompleted ? styles.completed : styles.normal]}>
      <Text style={[styles.text, isCompleted ? styles.completedText : styles.normalText]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  normal: {
    borderColor: "#D1D5DB",
    backgroundColor: "#F3F4F6",
  },
  completed: {
    borderColor: "#BBF7D0",
    backgroundColor: "#F0FDF4",
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
  },
  normalText: {
    color: "#374151",
  },
  completedText: {
    color: "#166534",
  },
});
