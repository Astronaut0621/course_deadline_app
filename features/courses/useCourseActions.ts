import { validateCourseColor, validateCourseName } from "./course.validators";
import { persistCreatedCourse, persistDeletedCourse, persistEditedCourse } from "../../services/course-service";
import { CourseEntity } from "../../store/course-store";
import { TaskEntity } from "../../store/task-store";

type CreateInput = { name: string; color: string };
type UpdateInput = { id: string; name: string; color: string };

type CourseStoreLike = {
  courses: CourseEntity[];
  createCourse: (course: CourseEntity) => CourseEntity | null;
  updateCourse: (courseId: string, patch: Partial<CourseEntity>) => CourseEntity | null;
  deleteCourse: (courseId: string) => boolean;
};

type TaskStoreLike = {
  tasks: TaskEntity[];
  deleteTasksByCourseId: (courseId: string) => number;
};

export function useCourseActions(courseStore: CourseStoreLike, taskStore: TaskStoreLike) {
  const createCourse = async (input: CreateInput): Promise<{ ok: boolean; error?: string }> => {
    const nameError = validateCourseName(input.name, courseStore.courses);
    if (nameError) {
      return { ok: false, error: nameError };
    }
    const colorError = validateCourseColor(input.color);
    if (colorError) {
      return { ok: false, error: colorError };
    }

    const result = await persistCreatedCourse({
      payload: { id: `c_${Date.now()}`, name: input.name, color: input.color },
      courses: courseStore.courses,
      createCourse: courseStore.createCourse,
    });
    return result.ok ? { ok: true } : { ok: false, error: result.error };
  };

  const updateCourse = async (input: UpdateInput): Promise<{ ok: boolean; error?: string }> => {
    const nameError = validateCourseName(input.name, courseStore.courses, input.id);
    if (nameError) {
      return { ok: false, error: nameError };
    }
    const colorError = validateCourseColor(input.color);
    if (colorError) {
      return { ok: false, error: colorError };
    }
    const result = await persistEditedCourse({
      courseId: input.id,
      patch: { name: input.name, color: input.color },
      courses: courseStore.courses,
      updateCourse: courseStore.updateCourse,
    });
    return result.ok ? { ok: true } : { ok: false, error: result.error };
  };

  const deleteCourse = async (
    courseId: string
  ): Promise<{ ok: boolean; deletedTaskCount: number; error?: string }> => {
    const result = await persistDeletedCourse({
      courseId,
      courses: courseStore.courses,
      tasks: taskStore.tasks,
      deleteCourse: courseStore.deleteCourse,
      deleteTasksByCourseId: taskStore.deleteTasksByCourseId,
    });
    return result.ok
      ? { ok: true, deletedTaskCount: result.deletedTaskCount }
      : { ok: false, deletedTaskCount: 0, error: result.error };
  };

  return { createCourse, updateCourse, deleteCourse };
}
