import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { TASK_STATUS_LABELS, TASK_STATUS_OPTIONS } from "../../constants/task-status";
import type { TaskStatus } from "../../store/task-store";
import type { TaskListItem } from "../../features/tasks/task.selectors";
import { DeadlineText } from "./DeadlineText";
import { TaskPriorityBadge } from "./TaskPriorityBadge";
import { TaskStatusBadge } from "./TaskStatusBadge";

type TaskCardProps = {
  task: TaskListItem;
  disabled?: boolean;
  busy?: boolean;
  onPress: (taskId: string) => void;
  onComplete: (taskId: string) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
  onDelete: (taskId: string) => void;
};

export function TaskCard({
  task,
  disabled = false,
  busy = false,
  onPress,
  onComplete,
  onChangeStatus,
  onDelete,
}: TaskCardProps) {
  const isCompleted = task.status === "COMPLETED";
  const isOverdue = new Date(task.dueAt).getTime() < Date.now() && !isCompleted;
  const isActionDisabled = disabled || busy;

  return (
    <Pressable
      style={[
        styles.card,
        isCompleted ? styles.completedCard : null,
        isOverdue ? styles.overdueCard : null,
        disabled ? styles.disabledCard : null,
      ]}
      disabled={disabled}
      onPress={() => onPress(task.id)}
    >
      <View style={styles.header}>
        <Text style={[styles.title, isCompleted ? styles.completedTitle : null]}>{task.title}</Text>
        <View style={[styles.courseDot, { backgroundColor: task.courseColor }]} />
      </View>

      <Text style={[styles.courseText, isCompleted ? styles.completedMeta : null]}>{task.courseName}</Text>
      <DeadlineText dueAt={task.dueAt} />

      <View style={styles.badgeRow}>
        <TaskPriorityBadge priority={task.priority} muted={isCompleted} />
        <TaskStatusBadge status={task.status} />
      </View>

      <View style={styles.actions}>
        <Pressable
          style={[styles.completeBtn, isCompleted ? styles.completeBtnDisabled : null]}
          onPress={() => onComplete(task.id)}
          disabled={isCompleted || isActionDisabled}
        >
          <Text style={styles.completeText}>{busy ? "处理中..." : isCompleted ? "已完成" : "标记完成"}</Text>
        </Pressable>
        <Pressable style={styles.deleteBtn} onPress={() => onDelete(task.id)} disabled={isActionDisabled}>
          <Text style={styles.deleteText}>删除</Text>
        </Pressable>
      </View>

      <View style={styles.statusActions}>
        {TASK_STATUS_OPTIONS.map((statusOption) => {
          const active = statusOption === task.status;
          return (
            <Pressable
              key={`${task.id}-${statusOption}`}
              style={[styles.statusBtn, active ? styles.statusBtnActive : null]}
              disabled={isActionDisabled || active}
              onPress={() => onChangeStatus(task.id, statusOption)}
            >
              <Text style={[styles.statusBtnText, active ? styles.statusBtnTextActive : null]}>
                {TASK_STATUS_LABELS[statusOption]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 14,
    gap: 8,
  },
  completedCard: {
    opacity: 0.75,
  },
  overdueCard: {
    borderColor: "#FCA5A5",
    backgroundColor: "#FEF2F2",
  },
  disabledCard: {
    opacity: 0.8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  completedTitle: {
    color: "#6B7280",
  },
  courseDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  courseText: {
    fontSize: 13,
    color: "#374151",
  },
  completedMeta: {
    color: "#9CA3AF",
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  completeBtn: {
    flex: 1,
    borderRadius: 8,
    backgroundColor: "#111827",
    paddingVertical: 10,
    alignItems: "center",
  },
  completeBtnDisabled: {
    backgroundColor: "#6B7280",
  },
  completeText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 13,
  },
  deleteBtn: {
    borderRadius: 8,
    backgroundColor: "#B91C1C",
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  deleteText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 13,
  },
  statusActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  statusBtn: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#FFFFFF",
  },
  statusBtnActive: {
    borderColor: "#111827",
    backgroundColor: "#E5E7EB",
  },
  statusBtnText: {
    fontSize: 12,
    color: "#374151",
  },
  statusBtnTextActive: {
    color: "#111827",
    fontWeight: "700",
  },
});
