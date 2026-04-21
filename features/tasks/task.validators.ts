import type { CourseEntity } from "../../store/course-store";
import type { TaskEntity } from "../../store/task-store";
import { TASK_PRIORITY_OPTIONS } from "../../constants/task-priority";
import { TASK_STATUS_OPTIONS } from "../../constants/task-status";

export type TaskValidationErrorCode =
  | "TITLE_REQUIRED"
  | "COURSE_REQUIRED"
  | "COURSE_NOT_FOUND"
  | "DUE_AT_REQUIRED"
  | "DUE_AT_INVALID"
  | "PRIORITY_INVALID"
  | "STATUS_INVALID";

export type TaskValidationResult = { ok: true } | { ok: false; code: TaskValidationErrorCode; error: string };

export function validateTaskPayload(
  payload: {
    title: string;
    courseId: string;
    dueAt: string;
    priority: TaskEntity["priority"];
    status: TaskEntity["status"];
  },
  courses: CourseEntity[],
): TaskValidationResult {
  const title = payload.title.trim();
  if (!title) {
    return { ok: false, code: "TITLE_REQUIRED", error: "任务标题不能为空" };
  }

  if (!payload.courseId) {
    return { ok: false, code: "COURSE_REQUIRED", error: "请选择所属课程" };
  }

  const hasCourse = courses.some((course) => course.id === payload.courseId);
  if (!hasCourse) {
    return { ok: false, code: "COURSE_NOT_FOUND", error: "所属课程不存在" };
  }

  if (!payload.dueAt) {
    return { ok: false, code: "DUE_AT_REQUIRED", error: "请选择截止时间" };
  }

  const dueMs = new Date(payload.dueAt).getTime();
  if (!Number.isFinite(dueMs)) {
    return { ok: false, code: "DUE_AT_INVALID", error: "截止时间不合法" };
  }

  if (!TASK_PRIORITY_OPTIONS.includes(payload.priority)) {
    return { ok: false, code: "PRIORITY_INVALID", error: "任务优先级不合法" };
  }

  if (!TASK_STATUS_OPTIONS.includes(payload.status)) {
    return { ok: false, code: "STATUS_INVALID", error: "任务状态不合法" };
  }

  return { ok: true };
}

