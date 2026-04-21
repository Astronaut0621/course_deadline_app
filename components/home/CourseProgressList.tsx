import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { CourseProgress, CourseProgressCard } from "./CourseProgressCard";

type CourseProgressListProps = {
  courses: CourseProgress[];
};

export function CourseProgressList({ courses }: CourseProgressListProps) {
  if (courses.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>暂无课程进度数据。</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={courses}
      keyExtractor={(item) => item.id}
      scrollEnabled={false}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => <CourseProgressCard course={item} />}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  emptyBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
  },
  emptyText: {
    fontSize: 13,
    color: "#6B7280",
  },
});
