import React from "react";
import { StyleSheet, Text, View } from "react-native";

export type CourseProgress = {
  id: string;
  name: string;
  color: string;
  totalTasks: number;
  completedTasks: number;
};

type CourseProgressCardProps = {
  course: CourseProgress;
};

export function CourseProgressCard({ course }: CourseProgressCardProps) {
  const progress = course.totalTasks === 0 ? 0 : Math.round((course.completedTasks / course.totalTasks) * 100);
  const progressRatio = Math.min(100, Math.max(0, progress));

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <View style={[styles.colorDot, { backgroundColor: course.color }]} />
        <Text style={styles.courseName}>{course.name}</Text>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>总任务 {course.totalTasks}</Text>
        <Text style={styles.metaText}>已完成 {course.completedTasks}</Text>
        <Text style={styles.metaText}>完成率 {progressRatio}%</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressRatio}%`, backgroundColor: course.color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  courseName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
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
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: "#E5E7EB",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
});
