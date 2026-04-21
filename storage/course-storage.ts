import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../constants/storage-keys";
import type { CourseEntity } from "../store/course-store";

export type CourseStorageErrorCode = "STORAGE_NOT_READY" | "COURSE_NOT_FOUND" | "COURSE_ALREADY_EXISTS";

export class CourseStorageError extends Error {
  code: CourseStorageErrorCode;

  constructor(code: CourseStorageErrorCode, message: string) {
    super(message);
    this.name = "CourseStorageError";
    this.code = code;
  }
}

function cloneCourse(course: CourseEntity): CourseEntity {
  return { ...course };
}

function isCourseEntityLike(value: unknown): value is CourseEntity {
  if (!value || typeof value !== "object") {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.color === "string" &&
    typeof record.createdAt === "string" &&
    typeof record.updatedAt === "string"
  );
}

function normalizeSeedCourses(courses: CourseEntity[]): CourseEntity[] {
  return courses.filter(isCourseEntityLike).map(cloneCourse);
}

async function writeStoredCourses(courses: CourseEntity[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(courses.map(cloneCourse)));
  } catch {
    throw new CourseStorageError("STORAGE_NOT_READY", "Course storage is not ready.");
  }
}

export async function readStoredCourses(seedCourses: CourseEntity[]): Promise<CourseEntity[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.COURSES);
    if (raw === null) {
      const seeded = normalizeSeedCourses(seedCourses);
      await writeStoredCourses(seeded);
      return seeded;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = normalizeSeedCourses(seedCourses);
      await writeStoredCourses(seeded);
      return seeded;
    }

    const filtered = parsed.filter(isCourseEntityLike).map(cloneCourse);
    if (filtered.length !== parsed.length) {
      await writeStoredCourses(filtered);
    }
    return filtered;
  } catch {
    throw new CourseStorageError("STORAGE_NOT_READY", "Course storage is not ready.");
  }
}

export async function createStoredCourse(newCourse: CourseEntity, allCourses: CourseEntity[]): Promise<void> {
  const stored = await readStoredCourses(allCourses);
  const exists = stored.some((course) => course.id === newCourse.id);
  if (exists) {
    throw new CourseStorageError("COURSE_ALREADY_EXISTS", "Course already exists in storage.");
  }
  await writeStoredCourses([...stored, cloneCourse(newCourse)]);
}

export async function updateStoredCourse(updatedCourse: CourseEntity, allCourses: CourseEntity[]): Promise<void> {
  const stored = await readStoredCourses(allCourses);
  const next = stored.map((course) => (course.id === updatedCourse.id ? cloneCourse(updatedCourse) : cloneCourse(course)));
  const hasTarget = next.some((course) => course.id === updatedCourse.id);
  if (!hasTarget) {
    throw new CourseStorageError("COURSE_NOT_FOUND", "Course does not exist in storage.");
  }
  await writeStoredCourses(next);
}

export async function deleteStoredCourse(courseId: string, allCourses: CourseEntity[]): Promise<void> {
  const stored = await readStoredCourses(allCourses);
  const next = stored.filter((course) => course.id !== courseId);
  if (next.length === stored.length) {
    throw new CourseStorageError("COURSE_NOT_FOUND", "Course does not exist in storage.");
  }
  await writeStoredCourses(next);
}

