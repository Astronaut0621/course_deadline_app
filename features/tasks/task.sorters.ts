import type { TaskEntity } from "../../store/task-store";

const PRIORITY_RANK: Record<TaskEntity["priority"], number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export function sortTasksByDueAtThenPriority(tasks: TaskEntity[]): TaskEntity[] {
  return [...tasks].sort((left, right) => {
    const leftDue = new Date(left.dueAt).getTime();
    const rightDue = new Date(right.dueAt).getTime();
    const dueDiff = leftDue - rightDue;
    if (dueDiff !== 0) {
      return dueDiff;
    }
    return (PRIORITY_RANK[right.priority] ?? 0) - (PRIORITY_RANK[left.priority] ?? 0);
  });
}

