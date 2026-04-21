import type { TaskStatus } from "../store/task-store";

export const TASK_STATUS_OPTIONS: TaskStatus[] = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED"];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: "未开始",
  IN_PROGRESS: "进行中",
  COMPLETED: "已完成",
};
