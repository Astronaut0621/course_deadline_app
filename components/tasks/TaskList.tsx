import React from "react";
import { FlatList } from "react-native";
import type { TaskStatus } from "../../store/task-store";
import type { TaskListItem } from "../../features/tasks/task.selectors";
import { TaskCard } from "./TaskCard";

type TaskListProps = {
  tasks: TaskListItem[];
  disabled?: boolean;
  activeTaskId?: string | null;
  onPressTask: (taskId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onChangeTaskStatus: (taskId: string, status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
};

export function TaskList({
  tasks,
  disabled = false,
  activeTaskId = null,
  onPressTask,
  onCompleteTask,
  onChangeTaskStatus,
  onDeleteTask,
}: TaskListProps) {
  return (
    <FlatList
      data={tasks}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ gap: 10, paddingBottom: 88 }}
      renderItem={({ item }) => (
        <TaskCard
          task={item}
          disabled={disabled}
          busy={activeTaskId === item.id}
          onPress={onPressTask}
          onComplete={onCompleteTask}
          onChangeStatus={onChangeTaskStatus}
          onDelete={onDeleteTask}
        />
      )}
      showsVerticalScrollIndicator={false}
    />
  );
}
