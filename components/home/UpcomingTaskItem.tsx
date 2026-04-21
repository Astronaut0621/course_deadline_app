import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export type UpcomingTask = {
  id: string;
  title: string;
  courseName: string;
  deadlineText: string;
  remainingText: string;
  priority: string;
  status: string;
};

type UpcomingTaskItemProps = {
  task: UpcomingTask;
  onPress?: (taskId: string) => void;
};

export function UpcomingTaskItem({ task, onPress }: UpcomingTaskItemProps) {
  const isOverdue = task.remainingText.includes("逾期");
  const priorityStyle =
    task.priority.includes("高") ? styles.priorityHigh : task.priority.includes("中") ? styles.priorityMedium : styles.priorityLow;

  return (
    <Pressable style={styles.container} onPress={() => onPress?.(task.id)}>
      <View style={styles.topRow}>
        <Text style={styles.titleText}>{task.title}</Text>
        <Text style={[styles.priorityText, priorityStyle]}>{task.priority}</Text>
      </View>

      <Text style={styles.courseText}>{task.courseName}</Text>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{task.deadlineText}</Text>
        <Text style={[styles.metaText, isOverdue && styles.overdueText]}>{task.remainingText}</Text>
        <Text style={styles.metaText}>{task.status}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  titleText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  priorityText: {
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
  },
  priorityHigh: {
    color: "#991B1B",
    backgroundColor: "#FEE2E2",
  },
  priorityMedium: {
    color: "#92400E",
    backgroundColor: "#FEF3C7",
  },
  priorityLow: {
    color: "#1D4ED8",
    backgroundColor: "#DBEAFE",
  },
  courseText: {
    fontSize: 13,
    color: "#6B7280",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metaText: {
    fontSize: 12,
    color: "#374151",
  },
  overdueText: {
    color: "#B91C1C",
    fontWeight: "700",
  },
});
