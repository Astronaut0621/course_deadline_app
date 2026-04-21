import { TaskEntity } from "../../store/task-store";
import type { CourseEntity } from "../../store/course-store";
import { filterTasks, type TaskFiltersState, TASK_FILTER_ALL } from "./task.filters";
import { sortTasksByDueAtThenPriority } from "./task.sorters";

const PRIORITY_RANK: Record<string, number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export function selectIncompleteTasks(tasks: TaskEntity[]): TaskEntity[] {
  return tasks.filter((task) => task.status !== "COMPLETED");
}

export function selectCompletedTasks(tasks: TaskEntity[]): TaskEntity[] {
  return tasks.filter((task) => task.status === "COMPLETED");
}

export function selectDueInSevenDaysCount(tasks: TaskEntity[], nowMs = Date.now()): number {
  const upperBound = nowMs + 7 * 24 * 60 * 60 * 1000;
  return selectIncompleteTasks(tasks).filter((task) => {
    const dueMs = new Date(task.dueAt).getTime();
    return dueMs >= nowMs && dueMs <= upperBound;
  }).length;
}

export function selectUpcomingTasks(tasks: TaskEntity[], limit = 5): TaskEntity[] {
  return selectIncompleteTasks(tasks)
    .sort((left, right) => {
      const dueDiff = new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime();
      if (dueDiff !== 0) {
        return dueDiff;
      }
      return (PRIORITY_RANK[right.priority] ?? 0) - (PRIORITY_RANK[left.priority] ?? 0);
    })
    .slice(0, limit);
}

export type TaskListItem = {
  id: string;
  title: string;
  courseId: string;
  courseName: string;
  courseColor: string;
  dueAt: string;
  priority: TaskEntity["priority"];
  status: TaskEntity["status"];
};

export function selectVisibleTaskListItems(
  tasks: TaskEntity[],
  courses: CourseEntity[],
  filters: TaskFiltersState,
): { items: TaskListItem[]; totalCount: number; filteredCount: number; orphanCount: number } {
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const totalCount = tasks.length;
  const tasksWithCourse = tasks.filter((task) => courseById.has(task.courseId));
  const orphanCount = tasks.length - tasksWithCourse.length;

  const filtered = filterTasks(tasksWithCourse, filters);
  const sorted = sortTasksByDueAtThenPriority(filtered);

  const items = sorted.map((task) => {
    const course = courseById.get(task.courseId);
    return {
      id: task.id,
      title: task.title,
      courseId: task.courseId,
      courseName: course?.name ?? "Unknown Course",
      courseColor: course?.color ?? "#9CA3AF",
      dueAt: task.dueAt,
      priority: task.priority,
      status: task.status,
    };
  });

  return { items, totalCount, filteredCount: items.length, orphanCount };
}

export function describeFilters(filters: TaskFiltersState): string {
  const parts: string[] = [];
  if (filters.courseId !== TASK_FILTER_ALL) {
    parts.push("已筛选课程");
  }
  if (filters.status !== TASK_FILTER_ALL) {
    parts.push("已筛选状态");
  }
  if (filters.priority !== TASK_FILTER_ALL) {
    parts.push("已筛选优先级");
  }
  return parts.length ? parts.join(" / ") : "未筛选";
}
