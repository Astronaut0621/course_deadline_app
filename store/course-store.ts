export type CourseEntity = {
  id: string;
  name: string;
  color: string;
  createdAt?: string;
  updatedAt?: string;
};

type CourseState = {
  courses: CourseEntity[];
  isLoading: boolean;
  setCourses: (courses: CourseEntity[]) => void;
  createCourse: (course: CourseEntity) => CourseEntity | null;
  updateCourse: (courseId: string, patch: Partial<CourseEntity>) => CourseEntity | null;
  deleteCourse: (courseId: string) => boolean;
};

const courseState: CourseState = {
  courses: [
    { id: "c1", name: "Math 201", color: "#4F46E5" },
    { id: "c2", name: "Physics 110", color: "#0EA5E9" },
    { id: "c3", name: "English 101", color: "#10B981" },
  ],
  isLoading: false,
  setCourses: (courses: CourseEntity[]) => {
    courseState.courses = courses;
  },
  createCourse: (course: CourseEntity) => {
    const exists = courseState.courses.some((current) => current.id === course.id);
    if (exists) {
      return null;
    }
    courseState.courses = [...courseState.courses, course];
    return course;
  },
  updateCourse: (courseId: string, patch: Partial<CourseEntity>) => {
    for (let index = 0; index < courseState.courses.length; index += 1) {
      const current = courseState.courses[index];
      if (current.id !== courseId) {
        continue;
      }
      const next: CourseEntity = {
        ...current,
        ...patch,
        id: current.id,
        createdAt: current.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      courseState.courses[index] = next;
      return next;
    }
    return null;
  },
  deleteCourse: (courseId: string) => {
    const nextCourses = courseState.courses.filter((course) => course.id !== courseId);
    if (nextCourses.length === courseState.courses.length) {
      return false;
    }
    courseState.courses = nextCourses;
    return true;
  },
};

export function useStore(): CourseState {
  return courseState;
}
