import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  TaskStorageError,
  createStoredTask,
  deleteStoredTask,
  updateStoredTask,
} from "./task-storage";
import { STORAGE_KEYS } from "../constants/storage-keys";
import type { TaskEntity } from "../store/task-store";

jest.mock("@react-native-async-storage/async-storage", () => {
  const memory = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => memory.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        memory.set(key, value);
      }),
      removeItem: jest.fn(async (key: string) => {
        memory.delete(key);
      }),
      clear: jest.fn(async () => {
        memory.clear();
      }),
    },
  };
});

function makeTask(id: string, patch: Partial<TaskEntity> = {}): TaskEntity {
  return {
    id,
    title: `Task ${id}`,
    description: "",
    attachments: [],
    courseId: "c1",
    dueAt: "2026-12-01T10:00:00.000Z",
    priority: "MEDIUM",
    status: "NOT_STARTED",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

async function readPersistedTasks(): Promise<TaskEntity[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.TASKS);
  return raw ? (JSON.parse(raw) as TaskEntity[]) : [];
}

describe("task-storage persistence", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it("creates a task into persisted storage", async () => {
    const seed = [makeTask("t1")];
    const newTask = makeTask("t2");

    await createStoredTask(newTask, seed);

    const persisted = await readPersistedTasks();
    expect(persisted).toHaveLength(2);
    expect(persisted.map((task) => task.id)).toEqual(["t1", "t2"]);
  });

  it("updates an existing persisted task", async () => {
    const seed = [makeTask("t1"), makeTask("t2")];
    await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(seed));

    await updateStoredTask(makeTask("t2", { title: "Updated title" }), seed);

    const persisted = await readPersistedTasks();
    expect(persisted.find((task) => task.id === "t2")?.title).toBe("Updated title");
  });

  it("deletes an existing persisted task", async () => {
    const seed = [makeTask("t1"), makeTask("t2")];
    await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(seed));

    await deleteStoredTask("t1", seed);

    const persisted = await readPersistedTasks();
    expect(persisted).toHaveLength(1);
    expect(persisted[0]?.id).toBe("t2");
  });

  it("cleans malformed persisted data before create", async () => {
    const valid = makeTask("t1");
    const malformed = { id: "bad", title: "invalid shape" };
    await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify([valid, malformed]));

    await createStoredTask(makeTask("t2"), [valid]);

    const persisted = await readPersistedTasks();
    expect(persisted.map((task) => task.id)).toEqual(["t1", "t2"]);
  });

  it("throws TASK_NOT_FOUND when updating missing task", async () => {
    const seed = [makeTask("t1")];
    await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(seed));

    await expect(updateStoredTask(makeTask("t2"), seed)).rejects.toMatchObject({
      code: "TASK_NOT_FOUND",
    });
  });

  it("throws STORAGE_NOT_READY when storage read fails", async () => {
    const seed = [makeTask("t1")];
    (AsyncStorage.getItem as unknown as jest.MockedFunction<typeof AsyncStorage.getItem>).mockRejectedValueOnce(
      new Error("read failed"),
    );

    await expect(createStoredTask(makeTask("t2"), seed)).rejects.toMatchObject({
      code: "STORAGE_NOT_READY",
    });
  });

  it("throws STORAGE_NOT_READY when storage write fails", async () => {
    const seed = [makeTask("t1")];
    (AsyncStorage.setItem as unknown as jest.MockedFunction<typeof AsyncStorage.setItem>).mockRejectedValueOnce(
      new Error("write failed"),
    );

    await expect(createStoredTask(makeTask("t2"), seed)).rejects.toMatchObject({
      code: "STORAGE_NOT_READY",
    });
  });

  it("throws TASK_ALREADY_EXISTS when creating duplicated task id", async () => {
    const seed = [makeTask("t1")];
    await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(seed));

    await expect(createStoredTask(makeTask("t1"), seed)).rejects.toMatchObject({
      code: "TASK_ALREADY_EXISTS",
    });
  });

  it("falls back to seed and rewrites when persisted value is not an array", async () => {
    const seed = [makeTask("t1")];
    await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify({ bad: "data" }));

    await createStoredTask(makeTask("t2"), seed);

    const persisted = await readPersistedTasks();
    expect(persisted.map((task) => task.id)).toEqual(["t1", "t2"]);
  });

  it("throws STORAGE_NOT_READY when persisted value is invalid JSON", async () => {
    const seed = [makeTask("t1")];
    await AsyncStorage.setItem(STORAGE_KEYS.TASKS, "{");

    await expect(createStoredTask(makeTask("t2"), seed)).rejects.toMatchObject({
      code: "STORAGE_NOT_READY",
    });
  });
});

