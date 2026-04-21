import type { TaskPriority } from "../store/task-store";

export const TASK_PRIORITY_OPTIONS: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "低优先级",
  MEDIUM: "中优先级",
  HIGH: "高优先级",
};
