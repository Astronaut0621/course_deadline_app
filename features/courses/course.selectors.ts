import { calculateCourseProgress } from "../../utils/course-progress";
import { CourseEntity } from "../../store/course-store";
import { TaskEntity } from "../../store/task-store";

export type CourseProgressEntity = {
  id: string;
  name: string;
  color: string;
  totalTasks: number;
  completedTasks: number;
  progress: number;
};

export type CourseStatsEntity = {
  id: string;
  name: string;
  color: string;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
};

export function selectCourseProgress(
  courses: CourseEntity[],
  tasks: TaskEntity[]
): CourseProgressEntity[] {
  return courses.map((course) => {
    const totalTasks = tasks.filter((task) => task.courseId === course.id).length;
    const completedTasks = tasks.filter(
      (task) => task.courseId === course.id && task.status === "COMPLETED"
    ).length;

    return {
      id: course.id,
      name: course.name,
      color: course.color,
      totalTasks,
      completedTasks,
      progress: calculateCourseProgress(completedTasks, totalTasks),
    };
  });
}

export function selectCourseStats(
  courses: CourseEntity[],
  tasks: TaskEntity[]
): CourseStatsEntity[] {
  return courses.map((course) => {
    const totalTasks = tasks.filter((task) => task.courseId === course.id).length;
    const completedTasks = tasks.filter(
      (task) => task.courseId === course.id && task.status === "COMPLETED"
    ).length;
    return {
      id: course.id,
      name: course.name,
      color: course.color,
      totalTasks,
      completedTasks,
      pendingTasks: Math.max(0, totalTasks - completedTasks),
    };
  });
}
