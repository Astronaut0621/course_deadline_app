import type { TaskEntity, TaskPriority, TaskStatus } from "../../store/task-store";

export const TASK_FILTER_ALL = "ALL" as const;

export type TaskCourseFilter = string | typeof TASK_FILTER_ALL;
export type TaskStatusFilter = TaskStatus | typeof TASK_FILTER_ALL;
export type TaskPriorityFilter = TaskPriority | typeof TASK_FILTER_ALL;

export type TaskFiltersState = {
  courseId: TaskCourseFilter;
  status: TaskStatusFilter;
  priority: TaskPriorityFilter;
};

export const DEFAULT_TASK_FILTERS: TaskFiltersState = {
  courseId: TASK_FILTER_ALL,
  status: TASK_FILTER_ALL,
  priority: TASK_FILTER_ALL,
};

export function filterTasks(tasks: TaskEntity[], filters: TaskFiltersState): TaskEntity[] {
  return tasks.filter((task) => {
    if (filters.courseId !== TASK_FILTER_ALL && task.courseId !== filters.courseId) {
      return false;
    }
    if (filters.status !== TASK_FILTER_ALL && task.status !== filters.status) {
      return false;
    }
    if (filters.priority !== TASK_FILTER_ALL && task.priority !== filters.priority) {
      return false;
    }
    return true;
  });
}

