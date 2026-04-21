import { describe, expect, it, jest } from "@jest/globals";
import { TASK_ACTION_ERROR_CODE, TASK_STORAGE_ERROR_CODE } from "../constants/task-error-codes";
import { STORAGE_KEYS } from "../constants/storage-keys";
import type { TaskEntity } from "../store/task-store";
import { TaskStorageError } from "../storage/task-storage";
import { persistCreatedTask, persistDeletedTask, persistEditedTask } from "./task-service";

jest.mock("../storage/task-storage", () => {
  const actual = jest.requireActual("../storage/task-storage") as typeof import("../storage/task-storage");
  return {
    __esModule: true,
    ...actual,
    createStoredTask: jest.fn(),
    deleteStoredTask: jest.fn(),
    updateStoredTask: jest.fn(),
  };
});

const storageModule = jest.mocked(jest.requireMock("../storage/task-storage") as typeof import("../storage/task-storage"));

function makeCreateInput() {
  return {
    payload: {
      title: "Task title",
      description: "",
      attachments: [],
      courseId: "c1",
      dueAt: "2026-12-01T10:00:00.000Z",
      priority: "MEDIUM" as const,
      status: "NOT_STARTED" as const,
    },
    tasks: [],
    createTask: jest.fn(() => null),
  };
}

function makeDeleteInput() {
  return {
    taskId: "t1",
    tasks: [
      {
        id: "t1",
        title: "Task title",
        description: "",
        attachments: [],
        courseId: "c1",
        dueAt: "2026-12-01T10:00:00.000Z",
        priority: "MEDIUM" as const,
        status: "NOT_STARTED" as const,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    deleteTask: jest.fn(() => false),
  };
}

function makeEditInput() {
  return {
    taskId: "t1",
    patch: { title: "Updated title" },
    tasks: [
      {
        id: "t1",
        title: "Task title",
        description: "",
        attachments: [],
        courseId: "c1",
        dueAt: "2026-12-01T10:00:00.000Z",
        priority: "MEDIUM" as const,
        status: "NOT_STARTED" as const,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    updateTask: jest.fn(() => null),
  };
}

describe("task-service error mapping", () => {
  it("maps STORAGE_NOT_READY for persistCreatedTask when storage returns STORAGE_NOT_READY and keeps error message", async () => {
    const input = makeCreateInput();
    storageModule.createStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.STORAGE_NOT_READY, "storage not ready"),
    );

    const result = await persistCreatedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
      error: "storage not ready",
    });
  });

  it("maps ordinary Error for persistCreatedTask when storage throws Error and keeps error message", async () => {
    const input = makeCreateInput();
    storageModule.createStoredTask.mockRejectedValueOnce(new Error("create write failed"));

    const result = await persistCreatedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
      error: "create write failed",
    });
  });

  it("maps non-Error thrown value for persistCreatedTask when storage throws non-Error and keeps default message", async () => {
    const input = makeCreateInput();
    storageModule.createStoredTask.mockRejectedValueOnce("unexpected failure");

    const result = await persistCreatedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR,
      error: "Unknown storage failure.",
    });
  });

  it("maps TASK_ALREADY_EXISTS for persistCreatedTask when storage returns TASK_ALREADY_EXISTS and keeps error message", async () => {
    const input = makeCreateInput();
    storageModule.createStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_ALREADY_EXISTS, "task already exists in storage"),
    );

    const result = await persistCreatedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.TASK_ALREADY_EXISTS,
      error: "task already exists in storage",
    });
  });

  it("maps TASK_NOT_FOUND for persistDeletedTask when storage returns TASK_NOT_FOUND and keeps error message", async () => {
    const input = makeDeleteInput();
    storageModule.deleteStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_NOT_FOUND, "task not found in storage"),
    );

    const result = await persistDeletedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.TASK_NOT_FOUND,
      error: "task not found in storage",
    });
  });

  it("maps TASK_ALREADY_EXISTS for persistDeletedTask when storage returns TASK_ALREADY_EXISTS and keeps error message", async () => {
    const input = makeDeleteInput();
    storageModule.deleteStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_ALREADY_EXISTS, "task already exists in storage"),
    );

    const result = await persistDeletedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.TASK_ALREADY_EXISTS,
      error: "task already exists in storage",
    });
  });

  it("maps TASK_NOT_FOUND for persistEditedTask when storage returns TASK_NOT_FOUND and keeps error message", async () => {
    const input = makeEditInput();
    storageModule.updateStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_NOT_FOUND, "task not found in storage"),
    );

    const result = await persistEditedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.TASK_NOT_FOUND,
      error: "task not found in storage",
    });
  });

  it("maps ordinary Error for persistEditedTask when storage throws Error and keeps error message", async () => {
    const input = makeEditInput();
    storageModule.updateStoredTask.mockRejectedValueOnce(new Error("write failed"));

    const result = await persistEditedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
      error: "write failed",
    });
  });

  it("maps STORAGE_NOT_READY for persistEditedTask when storage returns STORAGE_NOT_READY and keeps error message", async () => {
    const input = makeEditInput();
    storageModule.updateStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.STORAGE_NOT_READY, "storage not ready"),
    );

    const result = await persistEditedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
      error: "storage not ready",
    });
  });

  it("maps TASK_ALREADY_EXISTS for persistEditedTask when storage returns TASK_ALREADY_EXISTS and keeps error message", async () => {
    const input = makeEditInput();
    storageModule.updateStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_ALREADY_EXISTS, "task already exists in storage"),
    );

    const result = await persistEditedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.TASK_ALREADY_EXISTS,
      error: "task already exists in storage",
    });
  });

  it("maps ordinary Error for persistDeletedTask when storage throws Error and keeps error message", async () => {
    const input = makeDeleteInput();
    storageModule.deleteStoredTask.mockRejectedValueOnce(new Error("delete write failed"));

    const result = await persistDeletedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
      error: "delete write failed",
    });
  });

  it("maps STORAGE_NOT_READY for persistDeletedTask when storage returns STORAGE_NOT_READY and keeps error message", async () => {
    const input = makeDeleteInput();
    storageModule.deleteStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.STORAGE_NOT_READY, "storage not ready"),
    );

    const result = await persistDeletedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
      error: "storage not ready",
    });
  });

  it("maps non-Error thrown value for persistEditedTask when storage throws non-Error and keeps default message", async () => {
    const input = makeEditInput();
    storageModule.updateStoredTask.mockRejectedValueOnce("unexpected failure");

    const result = await persistEditedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR,
      error: "Unknown storage failure.",
    });
  });

  it("maps non-Error thrown value for persistDeletedTask when storage throws non-Error and keeps default message", async () => {
    const input = makeDeleteInput();
    storageModule.deleteStoredTask.mockRejectedValueOnce("unexpected failure");

    const result = await persistDeletedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR,
      error: "Unknown storage failure.",
    });
  });

  it("maps local deleteTask false to UNKNOWN_ERROR for persistDeletedTask", async () => {
    const input = makeDeleteInput();
    storageModule.deleteStoredTask.mockResolvedValueOnce(undefined);

    const result = await persistDeletedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR,
    });
  });

  it("maps local updateTask null to UNKNOWN_ERROR for persistEditedTask", async () => {
    const input = makeEditInput();
    storageModule.updateStoredTask.mockResolvedValueOnce(undefined);

    const result = await persistEditedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR,
    });
  });

  it("maps local createTask null to UNKNOWN_ERROR for persistCreatedTask", async () => {
    const input = makeCreateInput();
    storageModule.createStoredTask.mockResolvedValueOnce(undefined);

    const result = await persistCreatedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.UNKNOWN_ERROR,
    });
  });

  it("maps TASK_NOT_FOUND for persistCreatedTask when storage returns TASK_NOT_FOUND and keeps error message", async () => {
    const input = makeCreateInput();
    storageModule.createStoredTask.mockRejectedValueOnce(
      new TaskStorageError(TASK_STORAGE_ERROR_CODE.TASK_NOT_FOUND, "task not found in storage"),
    );

    const result = await persistCreatedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.TASK_NOT_FOUND,
      error: "task not found in storage",
    });
  });

  it("returns VALIDATION_FAILED for persistCreatedTask when payload is invalid", async () => {
    const input = makeCreateInput();
    input.payload.title = "   ";

    const result = await persistCreatedTask(input);

    expect(result).toMatchObject({
      ok: false,
      errorCode: TASK_ACTION_ERROR_CODE.VALIDATION_FAILED,
    });
  });
});

describe("task-service create failure (upper-level)", () => {
  it("maps storage write failure for persistCreatedTask when AsyncStorage.setItem rejects with non-Error and keeps default storage message", async () => {
    await jest.isolateModulesAsync(async () => {
      jest.resetModules();

      jest.doMock("../storage/task-storage", () => {
        const actual = jest.requireActual("../storage/task-storage") as typeof import("../storage/task-storage");
        return { __esModule: true, ...actual };
      });

      jest.doMock("@react-native-async-storage/async-storage", () => {
        const getItem = jest.fn();
        const setItem = jest.fn();
        return { __esModule: true, default: { getItem, setItem } };
      });

      const { persistCreatedTask } = await import("./task-service");
      const asyncStorageModule = await import("@react-native-async-storage/async-storage");
      const AsyncStorage = asyncStorageModule.default;

      const getItemMock = AsyncStorage.getItem as unknown as jest.MockedFunction<typeof AsyncStorage.getItem>;
      const setItemMock = AsyncStorage.setItem as unknown as jest.MockedFunction<typeof AsyncStorage.setItem>;

      getItemMock.mockResolvedValueOnce("[]");
      setItemMock.mockRejectedValueOnce("unexpected failure");

      const result = await persistCreatedTask({
        payload: {
          title: "Task title",
          description: "",
          attachments: [],
          courseId: "c1",
          dueAt: "2026-12-01T10:00:00.000Z",
          priority: "MEDIUM",
          status: "NOT_STARTED",
        },
        tasks: [],
        createTask: jest.fn(() => null),
      });

      expect(result).toMatchObject({
        ok: false,
        errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
        error: "Task storage is not ready.",
      });
    });
  });
});

describe("task-service edit failure (upper-level)", () => {
  it("maps storage write failure for persistEditedTask when AsyncStorage.setItem rejects with non-Error and keeps default storage message", async () => {
    await jest.isolateModulesAsync(async () => {
      jest.resetModules();

      jest.doMock("../storage/task-storage", () => {
        const actual = jest.requireActual("../storage/task-storage") as typeof import("../storage/task-storage");
        return { __esModule: true, ...actual };
      });

      jest.doMock("@react-native-async-storage/async-storage", () => {
        const getItem = jest.fn();
        const setItem = jest.fn();
        return { __esModule: true, default: { getItem, setItem } };
      });

      const { persistEditedTask } = await import("./task-service");
      const asyncStorageModule = await import("@react-native-async-storage/async-storage");
      const AsyncStorage = asyncStorageModule.default;

      const getItemMock = AsyncStorage.getItem as unknown as jest.MockedFunction<typeof AsyncStorage.getItem>;
      const setItemMock = AsyncStorage.setItem as unknown as jest.MockedFunction<typeof AsyncStorage.setItem>;

      const storedTasks: TaskEntity[] = [
        {
          id: "t1",
          title: "Task title",
          description: "",
          attachments: [],
          courseId: "c1",
          dueAt: "2026-12-01T10:00:00.000Z",
          priority: "MEDIUM",
          status: "NOT_STARTED",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ];

      getItemMock.mockResolvedValueOnce(JSON.stringify(storedTasks));
      setItemMock.mockRejectedValueOnce("unexpected failure");

      const result = await persistEditedTask({
        taskId: "t1",
        patch: { title: "Updated title" },
        tasks: storedTasks,
        updateTask: jest.fn(() => null),
      });

      expect(result).toMatchObject({
        ok: false,
        errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
        error: "Task storage is not ready.",
      });
    });
  });
});

describe("task-service delete failure (upper-level)", () => {
  it("maps storage write failure for persistDeletedTask when AsyncStorage.setItem rejects with non-Error and keeps default storage message", async () => {
    await jest.isolateModulesAsync(async () => {
      jest.resetModules();

      jest.doMock("../storage/task-storage", () => {
        const actual = jest.requireActual("../storage/task-storage") as typeof import("../storage/task-storage");
        return { __esModule: true, ...actual };
      });

      jest.doMock("@react-native-async-storage/async-storage", () => {
        const getItem = jest.fn();
        const setItem = jest.fn();
        return { __esModule: true, default: { getItem, setItem } };
      });

      const { persistDeletedTask } = await import("./task-service");
      const asyncStorageModule = await import("@react-native-async-storage/async-storage");
      const AsyncStorage = asyncStorageModule.default;

      const getItemMock = AsyncStorage.getItem as unknown as jest.MockedFunction<typeof AsyncStorage.getItem>;
      const setItemMock = AsyncStorage.setItem as unknown as jest.MockedFunction<typeof AsyncStorage.setItem>;

      const storedTasks: TaskEntity[] = [
        {
          id: "t1",
          title: "Task title",
          description: "",
          attachments: [],
          courseId: "c1",
          dueAt: "2026-12-01T10:00:00.000Z",
          priority: "MEDIUM",
          status: "NOT_STARTED",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ];

      getItemMock.mockResolvedValueOnce(JSON.stringify(storedTasks));
      setItemMock.mockRejectedValueOnce("unexpected failure");

      const result = await persistDeletedTask({
        taskId: "t1",
        tasks: storedTasks,
        deleteTask: jest.fn(() => false),
      });

      expect(result).toMatchObject({
        ok: false,
        errorCode: TASK_ACTION_ERROR_CODE.STORAGE_WRITE_FAILED,
        error: "Task storage is not ready.",
      });
    });
  });
});

describe("task-service create success (upper-level)", () => {
  it("returns ok for persistCreatedTask when AsyncStorage read/write succeeds and keeps task consistent with store callback input", async () => {
    await jest.isolateModulesAsync(async () => {
      jest.resetModules();

      jest.doMock("../storage/task-storage", () => {
        const actual = jest.requireActual("../storage/task-storage") as typeof import("../storage/task-storage");
        return { __esModule: true, ...actual };
      });

      jest.doMock("@react-native-async-storage/async-storage", () => {
        const getItem = jest.fn();
        const setItem = jest.fn();
        return { __esModule: true, default: { getItem, setItem } };
      });

      const { persistCreatedTask } = await import("./task-service");
      const asyncStorageModule = await import("@react-native-async-storage/async-storage");
      const AsyncStorage = asyncStorageModule.default;

      const getItemMock = AsyncStorage.getItem as unknown as jest.MockedFunction<typeof AsyncStorage.getItem>;
      const setItemMock = AsyncStorage.setItem as unknown as jest.MockedFunction<typeof AsyncStorage.setItem>;

      getItemMock.mockResolvedValueOnce("[]");
      setItemMock.mockResolvedValueOnce(undefined);

      const createTask = jest.fn((task: TaskEntity) => task);

      const result = await persistCreatedTask({
        payload: {
          title: "Task title",
          description: "",
          attachments: [],
          courseId: "c1",
          dueAt: "2026-12-01T10:00:00.000Z",
          priority: "MEDIUM",
          status: "NOT_STARTED",
        },
        tasks: [],
        createTask,
      });

      expect(result.ok).toBe(true);
      if (!result.ok) {
        throw new Error("Expected ok result.");
      }

      expect(createTask).toHaveBeenCalledTimes(1);
      const createdTask = createTask.mock.calls[0]?.[0];
      expect(result.task).toEqual(createdTask);

      expect(setItemMock).toHaveBeenCalledTimes(1);
      expect(setItemMock.mock.calls[0]?.[0]).toBe(STORAGE_KEYS.TASKS);
    });
  });
});

