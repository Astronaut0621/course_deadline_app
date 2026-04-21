import type { TaskEntity } from "../store/task-store";
import {
  TaskStorageError,
  createStoredTask,
  deleteStoredTask,
  readStoredTasksForHydration,
  updateStoredTask,
} from "../storage/task-storage";
import type { TaskActionErrorCode } from "../constants/task-error-codes";
import { TASK_ACTION_ERROR_CODE, TASK_STORAGE_ERROR_CODE } from "../constants/task-error-codes";

type EditTaskInput = {
  taskId: string;
  patch: Partial<TaskEntity>;
  tasks: TaskEntity[];
  updateTask: (taskId: string, nextPatch: Partial<TaskEntity>) => TaskEntity | null;
};

type EditTaskResult =
  | { ok: true; task: TaskEntity }
  | { ok: false; errorCode: TaskActionErrorCode; error: string };

type DeleteTaskInput = {
  taskId: string;
  tasks: TaskEntity[];
  deleteTask: (taskId: string) => boolean;
};

type DeleteTaskResult = { ok: true } | { ok: false; errorCode: TaskActionErrorCode; error: string };

type CreateTaskInput = {
  payload: {
    title: string;
    description: string;
    attachments: TaskEntity["attachments"];
    courseId: string;
    dueAt: string;
    priority: TaskEntity["priority"];
    status: TaskEntity["status"];
  };
  tasks: TaskEntity[];
  createTask: (task: TaskEntity) => TaskEntity | null;
};

type CreateTaskResult =
  | { ok: true; task: TaskEntity }
  | { ok: false; errorCode: TaskActionErrorCode; error: string };

export type { TaskActionErrorCode } from "../constants/task-error-codes";

function mapStorageErrorToActionFailure(error: unknown): { errorCode: TaskActionErrorCode; error: string } {
  if (error instanceof TaskStorageError) {
    if (error.code === TASK_STORAGE_ERROR_CODE.TASK_NOT_FOUND) {
      return {
        errorCode: TASK_ACTION_ERROR_CODE.TASK_NOT_FOUND,
        error: error.message,
      };
    }
    if (error.code === TASK_STORAGE_ERROR_CODE.TASK_ALREADY_EXISTS) {
      return {
        errorCode: TASK_ACTION_ERROR_CODE.TASK_ALREADY_EXISTS,
        error: error.message,
      };
    }
    return {
      errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
      error: error.message,
    };
  }

  if (error instanceof Error) {
    return {
      errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
      error: error.message,
    };
  }

  return {
    errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR,
    error: "Unknown storage failure.",
  };
}

export async function hydrateTasks(
  seedTasks: TaskEntity[],
): Promise<{ ok: true; tasks: TaskEntity[] } | { ok: false; error: string }> {
  try {
    const tasks = await readStoredTasksForHydration(seedTasks);
    return { ok: true, tasks };
  } catch (error) {
    const mapped = mapStorageErrorToActionFailure(error);
    return { ok: false, error: mapped.error };
  }
}

export async function persistEditedTask(input: EditTaskInput): Promise<EditTaskResult> {
  const existingTask = input.tasks.find((task) => task.id === input.taskId);
  if (!existingTask) {
    return { ok: false, errorCode: TASK_ACTION_ERROR_CODE.TASK_NOT_FOUND, error: "Task not found." };
  }

  const mergedTask: TaskEntity = {
    ...existingTask,
    ...input.patch,
    id: existingTask.id,
    createdAt: existingTask.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await updateStoredTask(mergedTask, input.tasks);
  } catch (error) {
    return { ok: false, ...mapStorageErrorToActionFailure(error) };
  }

  const updated = input.updateTask(input.taskId, input.patch);
  if (!updated) {
    return { ok: false, errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR, error: "Task update failed." };
  }

  return { ok: true, task: updated };
}

export async function persistDeletedTask(input: DeleteTaskInput): Promise<DeleteTaskResult> {
  const existingTask = input.tasks.find((task) => task.id === input.taskId);
  if (!existingTask) {
    return { ok: false, errorCode: TASK_ACTION_ERROR_CODE.TASK_NOT_FOUND, error: "Task not found." };
  }

  try {
    await deleteStoredTask(input.taskId, input.tasks);
  } catch (error) {
    return { ok: false, ...mapStorageErrorToActionFailure(error) };
  }

  const removed = input.deleteTask(input.taskId);
  if (!removed) {
    return { ok: false, errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR, error: "Task delete failed." };
  }

  return { ok: true };
}

export async function persistCreatedTask(input: CreateTaskInput): Promise<CreateTaskResult> {
  if (!input.payload.title.trim() || !input.payload.courseId || !input.payload.dueAt) {
    return {
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.VALIDATION_FAILED,
      error: "Task payload validation failed.",
    };
  }

  const now = new Date().toISOString();
  const nextTask: TaskEntity = {
    id: `t${Date.now()}`,
    title: input.payload.title,
    description: input.payload.description,
    attachments: input.payload.attachments,
    courseId: input.payload.courseId,
    dueAt: input.payload.dueAt,
    priority: input.payload.priority,
    status: input.payload.status,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await createStoredTask(nextTask, input.tasks);
  } catch (error) {
    return { ok: false, ...mapStorageErrorToActionFailure(error) };
  }

  const created = input.createTask(nextTask);
  if (!created) {
    return { ok: false, errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR, error: "Task create failed." };
  }

  return { ok: true, task: created };
}
