import type { CourseEntity } from "../store/course-store";
import type { TaskEntity } from "../store/task-store";
import {
  CourseStorageError,
  createStoredCourse,
  deleteStoredCourse,
  readStoredCourses,
  updateStoredCourse,
} from "../storage/course-storage";
import { overwriteStoredTasks } from "../storage/task-storage";

export type CourseActionErrorCode =
  | "VALIDATION_FAILED"
  | "COURSE_NOT_FOUND"
  | "COURSE_ALREADY_EXISTS"
  | "STORAGE_WRITE_FAILED"
  | "UNKNOWN_ERROR";

type CreateCourseInput = {
  payload: { id: string; name: string; color: string };
  courses: CourseEntity[];
  createCourse: (course: CourseEntity) => CourseEntity | null;
};

type UpdateCourseInput = {
  courseId: string;
  patch: { name: string; color: string };
  courses: CourseEntity[];
  updateCourse: (courseId: string, patch: Partial<CourseEntity>) => CourseEntity | null;
};

type DeleteCourseInput = {
  courseId: string;
  courses: CourseEntity[];
  tasks: TaskEntity[];
  deleteCourse: (courseId: string) => boolean;
  deleteTasksByCourseId: (courseId: string) => number;
};

type CreateCourseResult = { ok: true; course: CourseEntity } | { ok: false; errorCode: CourseActionErrorCode; error: string };
type UpdateCourseResult = { ok: true; course: CourseEntity } | { ok: false; errorCode: CourseActionErrorCode; error: string };
type DeleteCourseResult =
  | { ok: true; deletedTaskCount: number }
  | { ok: false; errorCode: CourseActionErrorCode; error: string };

function mapStorageError(error: unknown): { errorCode: CourseActionErrorCode; error: string } {
  if (error instanceof CourseStorageError) {
    if (error.code === "COURSE_NOT_FOUND") {
      return { errorCode: "COURSE_NOT_FOUND", error: error.message };
    }
    if (error.code === "COURSE_ALREADY_EXISTS") {
      return { errorCode: "COURSE_ALREADY_EXISTS", error: error.message };
    }
    return { errorCode: "STORAGE_WRITE_FAILED", error: error.message };
  }
  if (error instanceof Error) {
    return { errorCode: "STORAGE_WRITE_FAILED", error: error.message };
  }
  return { errorCode: "UNKNOWN_ERROR", error: "Unknown storage failure." };
}

export async function hydrateCourses(seedCourses: CourseEntity[]): Promise<{ ok: true; courses: CourseEntity[] } | { ok: false; error: string }> {
  try {
    const courses = await readStoredCourses(seedCourses);
    return { ok: true, courses };
  } catch (error) {
    const mapped = mapStorageError(error);
    return { ok: false, error: mapped.error };
  }
}

export async function persistCreatedCourse(input: CreateCourseInput): Promise<CreateCourseResult> {
  if (!input.payload.name.trim() || !input.payload.color) {
    return { ok: false, errorCode: "VALIDATION_FAILED", error: "Course payload validation failed." };
  }
  const now = new Date().toISOString();
  const next: CourseEntity = {
    id: input.payload.id,
    name: input.payload.name.trim(),
    color: input.payload.color,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await createStoredCourse(next, input.courses);
  } catch (error) {
    return { ok: false, ...mapStorageError(error) };
  }

  const created = input.createCourse(next);
  if (!created) {
    return { ok: false, errorCode: "UNKNOWN_ERROR", error: "Course create failed." };
  }
  return { ok: true, course: created };
}

export async function persistEditedCourse(input: UpdateCourseInput): Promise<UpdateCourseResult> {
  const existing = input.courses.find((course) => course.id === input.courseId);
  if (!existing) {
    return { ok: false, errorCode: "COURSE_NOT_FOUND", error: "Course not found." };
  }
  const merged: CourseEntity = {
    ...existing,
    name: input.patch.name.trim(),
    color: input.patch.color,
    id: existing.id,
    createdAt: existing.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await updateStoredCourse(merged, input.courses);
  } catch (error) {
    return { ok: false, ...mapStorageError(error) };
  }

  const updated = input.updateCourse(input.courseId, { name: merged.name, color: merged.color });
  if (!updated) {
    return { ok: false, errorCode: "UNKNOWN_ERROR", error: "Course update failed." };
  }
  return { ok: true, course: updated };
}

export async function persistDeletedCourse(input: DeleteCourseInput): Promise<DeleteCourseResult> {
  const existing = input.courses.find((course) => course.id === input.courseId);
  if (!existing) {
    return { ok: false, errorCode: "COURSE_NOT_FOUND", error: "Course not found." };
  }

  try {
    await deleteStoredCourse(input.courseId, input.courses);
  } catch (error) {
    return { ok: false, ...mapStorageError(error) };
  }

  const deletedCourse = input.deleteCourse(input.courseId);
  if (!deletedCourse) {
    return { ok: false, errorCode: "UNKNOWN_ERROR", error: "Course delete failed." };
  }

  const deletedTaskCount = input.deleteTasksByCourseId(input.courseId);
  const remainingTasks = input.tasks.filter((task) => task.courseId !== input.courseId);

  try {
    await overwriteStoredTasks(remainingTasks);
  } catch (error) {
    return { ok: false, ...mapStorageError(error) };
  }

  return { ok: true, deletedTaskCount };
}

