export function calculateCourseProgress(completedTasks: number, totalTasks: number): number {
  if (totalTasks <= 0) {
    return 0;
  }
  const raw = Math.round((completedTasks / totalTasks) * 100);
  if (!Number.isFinite(raw)) {
    return 0;
  }
  return Math.max(0, Math.min(100, raw));
}
