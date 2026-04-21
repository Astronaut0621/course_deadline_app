export const COURSE_COLORS = [
  "#4F46E5",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#22C55E",
  "#84CC16",
  "#EAB308",
  "#F97316",
  "#DC2626",
  "#7C3AED",
  "#2563EB",
  "#0891B2",
  "#14B8A6",
  "#65A30D",
] as const;

export type CourseColor = (typeof COURSE_COLORS)[number];
