import { COURSE_COLORS } from "../../constants/course-colors";
import { CourseEntity } from "../../store/course-store";

export function validateCourseName(name: string, courses: CourseEntity[], editingId?: string): string | null {
  const normalized = name.trim();
  if (!normalized) {
    return "课程名称不能为空";
  }

  const duplicated = courses.some(
    (course) => course.id !== editingId && course.name.trim().toLowerCase() === normalized.toLowerCase()
  );
  if (duplicated) {
    return "课程名称不能重复";
  }

  return null;
}

export function validateCourseColor(color: string): string | null {
  if (!COURSE_COLORS.includes(color as (typeof COURSE_COLORS)[number])) {
    return "课程颜色不合法";
  }
  return null;
}
