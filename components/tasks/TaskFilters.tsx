import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { TASK_PRIORITY_LABELS, TASK_PRIORITY_OPTIONS } from "../../constants/task-priority";
import { TASK_STATUS_LABELS, TASK_STATUS_OPTIONS } from "../../constants/task-status";
import type { CourseEntity } from "../../store/course-store";
import {
  TASK_FILTER_ALL,
  type TaskCourseFilter,
  type TaskFiltersState,
  type TaskPriorityFilter,
  type TaskStatusFilter,
} from "../../features/tasks/task.filters";

type TaskFiltersProps = {
  filters: TaskFiltersState;
  courses: CourseEntity[];
  onCourseChange: (courseId: TaskCourseFilter) => void;
  onStatusChange: (status: TaskStatusFilter) => void;
  onPriorityChange: (priority: TaskPriorityFilter) => void;
};

export function TaskFilters({
  filters,
  courses,
  onCourseChange,
  onStatusChange,
  onPriorityChange,
}: TaskFiltersProps) {
  return (
    <View style={styles.card}>
      <FilterRow
        label="课程"
        options={[{ id: TASK_FILTER_ALL, label: "全部课程" }, ...courses.map((c) => ({ id: c.id, label: c.name }))]}
        selected={filters.courseId}
        onSelect={onCourseChange}
      />
      <FilterRow
        label="状态"
        options={[
          { id: TASK_FILTER_ALL, label: "全部状态" },
          ...TASK_STATUS_OPTIONS.map((status) => ({ id: status, label: TASK_STATUS_LABELS[status] })),
        ]}
        selected={filters.status}
        onSelect={onStatusChange}
      />
      <FilterRow
        label="优先级"
        options={[
          { id: TASK_FILTER_ALL, label: "全部优先级" },
          ...TASK_PRIORITY_OPTIONS.map((priority) => ({ id: priority, label: TASK_PRIORITY_LABELS[priority] })),
        ]}
        selected={filters.priority}
        onSelect={onPriorityChange}
      />
    </View>
  );
}

type FilterRowProps = {
  label: string;
  options: Array<{ id: string; label: string }>;
  selected: string;
  onSelect: (id: string) => void;
};

function FilterRow({ label, options, selected, onSelect }: FilterRowProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowTitle}>{label}</Text>
      <View style={styles.optionWrap}>
        {options.map((option) => {
          const active = option.id === selected;
          return (
            <Pressable
              key={`${label}-${option.id}`}
              style={[styles.option, active ? styles.optionActive : null]}
              onPress={() => onSelect(option.id)}
            >
              <Text style={[styles.optionText, active ? styles.optionTextActive : null]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  row: {
    gap: 6,
  },
  rowTitle: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
  },
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  option: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#FFFFFF",
  },
  optionActive: {
    borderColor: "#111827",
    backgroundColor: "#E5E7EB",
  },
  optionText: {
    fontSize: 12,
    color: "#374151",
  },
  optionTextActive: {
    color: "#111827",
    fontWeight: "700",
  },
});
