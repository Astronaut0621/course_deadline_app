import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export type CourseCardData = {
  id: string;
  name: string;
  color: string;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
};

type CourseCardProps = {
  course: CourseCardData;
  onPress: (courseId: string) => void;
  onEdit: (courseId: string) => void;
  onDelete: (courseId: string) => void;
};

export function CourseCard({ course, onPress, onEdit, onDelete }: CourseCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Pressable style={styles.titleWrap} onPress={() => onPress(course.id)}>
          <View style={[styles.dot, { backgroundColor: course.color }]} />
          <Text style={styles.title}>{course.name}</Text>
        </Pressable>
        <View style={styles.actions}>
          <Pressable style={styles.editBtn} onPress={() => onEdit(course.id)}>
            <Text style={styles.editText}>编辑</Text>
          </Pressable>
          <Pressable style={styles.deleteBtn} onPress={() => onDelete(course.id)}>
            <Text style={styles.deleteText}>删除</Text>
          </Pressable>
        </View>
      </View>

      <Pressable style={styles.stats} onPress={() => onPress(course.id)}>
        <Text style={styles.statText}>总任务 {course.totalTasks}</Text>
        <Text style={styles.statText}>已完成 {course.completedTasks}</Text>
        <Text style={styles.statText}>未完成 {course.pendingTasks}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#FFF", borderRadius: 12, padding: 12, gap: 10 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  titleWrap: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  title: { fontSize: 16, fontWeight: "700", color: "#111827", flexShrink: 1 },
  actions: { flexDirection: "row", gap: 8 },
  editBtn: { backgroundColor: "#E0E7FF", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  editText: { color: "#3730A3", fontSize: 12, fontWeight: "600" },
  deleteBtn: { backgroundColor: "#FEE2E2", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  deleteText: { color: "#991B1B", fontSize: 12, fontWeight: "600" },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statText: { fontSize: 12, color: "#374151" },
});
