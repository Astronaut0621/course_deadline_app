import type { TaskEntity } from "../store/task-store";
import type { TaskStorageErrorCode } from "../constants/task-error-codes";
import { TASK_STORAGE_ERROR_CODE } from "../constants/task-error-codes";
import { STORAGE_KEYS } from "../constants/storage-keys";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type { TaskStorageErrorCode } from "../constants/task-error-codes";

export class TaskStorageError extends Error {
  code: TaskStorageErrorCode;

  constructor(code: TaskStorageErrorCode, message: string) {
    super(message);
    this.name = "TaskStorageError";
    this.code = code;
  }
}

function cloneTask(task: TaskEntity): TaskEntity {
  return {
    ...task,
    attachments: task.attachments.map((attachment) => ({ ...attachment })),
  };
}

function isTaskPriority(value: unknown): value is TaskEntity["priority"] {
  return value === "LOW" || value === "MEDIUM" || value === "HIGH";
}

function isTaskStatus(value: unknown): value is TaskEntity["status"] {
  return value === "NOT_STARTED" || value === "IN_PROGRESS" || value === "COMPLETED";
}

function isTaskEntityLike(value: unknown): value is TaskEntity {
  if (!value || typeof value !== "object") {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.title === "string" &&
    typeof record.description === "string" &&
    Array.isArray(record.attachments) &&
    record.attachments.every((attachment) => {
      if (!attachment || typeof attachment !== "object") {
        return false;
      }
      const entry = attachment as Record<string, unknown>;
      return (
        typeof entry.id === "string" &&
        typeof entry.name === "string" &&
        typeof entry.mimeType === "string" &&
        typeof entry.size === "number" &&
        Number.isFinite(entry.size) &&
        typeof entry.dataUrl === "string" &&
        typeof entry.createdAt === "string"
      );
    }) &&
    typeof record.courseId === "string" &&
    typeof record.dueAt === "string" &&
    isTaskPriority(record.priority) &&
    isTaskStatus(record.status) &&
    typeof record.createdAt === "string" &&
    typeof record.updatedAt === "string"
  );
}

function normalizeSeedTasks(tasks: TaskEntity[]): TaskEntity[] {
  return tasks
    .filter(isTaskEntityLike)
    .map(cloneTask);
}

async function writeStoredTasks(tasks: TaskEntity[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks.map(cloneTask)));
  } catch {
    throw new TaskStorageError(
      TASK_STORAGE_ERROR_CODE.STORAGE_NOT_READY,
      "Task storage is not ready.",
    );
  }
}

export async function overwriteStoredTasks(allTasks: TaskEntity[]): Promise<void> {
  await writeStoredTasks(allTasks);
}

async function readStoredTasks(seedTasks: TaskEntity[]): Promise<TaskEntity[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.TASKS);
    if (raw === null) {
      const seeded = normalizeSeedTasks(seedTasks);
      await writeStoredTasks(seeded);
      return seeded;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = normalizeSeedTasks(seedTasks);
      await writeStoredTasks(seeded);
      return seeded;
    }

    const filtered = parsed.filter(isTaskEntityLike).map(cloneTask);
    if (filtered.length !== parsed.length) {
      // Clean malformed persisted entries and keep only valid tasks.
      await writeStoredTasks(filtered);
    }
    return filtered;
  } catch {
    throw new TaskStorageError(
      TASK_STORAGE_ERROR_CODE.STORAGE_NOT_READY,
      "Task storage is not ready.",
    );
  }
}

export async function readStoredTasksForHydration(seedTasks: TaskEntity[]): Promise<TaskEntity[]> {
  return readStoredTasks(seedTasks);
}

export async function updateStoredTask(updatedTask: TaskEntity, allTasks: TaskEntity[]): Promise<void> {
  const storedTasks = await readStoredTasks(allTasks);
  const nextTasks = storedTasks.map((task) =>
    task.id === updatedTask.id ? { ...updatedTask } : { ...task },
  );
  const hasTargetTask = nextTasks.some((task) => task.id === updatedTask.id);

  if (!hasTargetTask) {
    throw new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_NOT_FOUND, "Task does not exist in storage.");
  }

  await writeStoredTasks(nextTasks);
}

export async function deleteStoredTask(taskId: string, allTasks: TaskEntity[]): Promise<void> {
  const storedTasks = await readStoredTasks(allTasks);
  const nextTasks = storedTasks.filter((task) => task.id !== taskId);
  if (nextTasks.length === storedTasks.length) {
    throw new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_NOT_FOUND, "Task does not exist in storage.");
  }

  await writeStoredTasks(nextTasks);
}

export async function createStoredTask(newTask: TaskEntity, allTasks: TaskEntity[]): Promise<void> {
  const storedTasks = await readStoredTasks(allTasks);
  const exists = storedTasks.some((task) => task.id === newTask.id);
  if (exists) {
    throw new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_ALREADY_EXISTS, "Task already exists in storage.");
  }

  await writeStoredTasks([...storedTasks, cloneTask(newTask)]);
}
