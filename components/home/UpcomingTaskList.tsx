import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { UpcomingTask, UpcomingTaskItem } from "./UpcomingTaskItem";

type UpcomingTaskListProps = {
  tasks: UpcomingTask[];
  onTaskPress?: (taskId: string) => void;
};

export function UpcomingTaskList({ tasks, onTaskPress }: UpcomingTaskListProps) {
  if (tasks.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>暂无最近截止任务。</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={tasks}
      keyExtractor={(item) => item.id}
      scrollEnabled={false}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => <UpcomingTaskItem task={item} onPress={onTaskPress} />}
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
