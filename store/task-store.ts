export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";
export type TaskStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
export type TaskAttachment = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  createdAt: string;
};

export type TaskEntity = {
  id: string;
  title: string;
  description: string;
  attachments: TaskAttachment[];
  courseId: string;
  dueAt: string;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
};

type TaskState = {
  tasks: TaskEntity[];
  isLoading: boolean;
  setTasks: (tasks: TaskEntity[]) => void;
  createTask: (task: TaskEntity) => TaskEntity | null;
  updateTask: (taskId: string, patch: Partial<TaskEntity>) => TaskEntity | null;
  deleteTask: (taskId: string) => boolean;
  deleteTasksByCourseId: (courseId: string) => number;
};

const now = Date.now();
const day = 24 * 60 * 60 * 1000;

const taskState: TaskState = {
  tasks: [
    {
      id: "t1",
      title: "Calculus Quiz Preparation",
      description: "",
      attachments: [],
      courseId: "c1",
      dueAt: new Date(now + day).toISOString(),
      priority: "HIGH",
      status: "IN_PROGRESS",
      createdAt: new Date(now - 7 * day).toISOString(),
      updatedAt: new Date(now - day).toISOString(),
    },
    {
      id: "t2",
      title: "Lab Report Draft",
      description: "",
      attachments: [],
      courseId: "c2",
      dueAt: new Date(now + 3 * day).toISOString(),
      priority: "MEDIUM",
      status: "NOT_STARTED",
      createdAt: new Date(now - 5 * day).toISOString(),
      updatedAt: new Date(now - 2 * day).toISOString(),
    },
    {
      id: "t3",
      title: "Essay Revision",
      description: "",
      attachments: [],
      courseId: "c3",
      dueAt: new Date(now).toISOString(),
      priority: "HIGH",
      status: "NOT_STARTED",
      createdAt: new Date(now - 2 * day).toISOString(),
      updatedAt: new Date(now - day).toISOString(),
    },
    {
      id: "t4",
      title: "Reading Summary",
      description: "",
      attachments: [],
      courseId: "c3",
      dueAt: new Date(now - 2 * day).toISOString(),
      priority: "LOW",
      status: "COMPLETED",
      createdAt: new Date(now - 10 * day).toISOString(),
      updatedAt: new Date(now - 3 * day).toISOString(),
    },
  ],
  isLoading: false,
  setTasks: (tasks: TaskEntity[]) => {
    taskState.tasks = tasks;
  },
  createTask: (task: TaskEntity) => {
    const exists = taskState.tasks.some((current) => current.id === task.id);
    if (exists) {
      return null;
    }
    taskState.tasks = [...taskState.tasks, task];
    return task;
  },
  updateTask: (taskId: string, patch: Partial<TaskEntity>) => {
    for (let index = 0; index < taskState.tasks.length; index += 1) {
      const current = taskState.tasks[index];
      if (current.id !== taskId) {
        continue;
      }

      const next: TaskEntity = {
        ...current,
        ...patch,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString(),
      };
      taskState.tasks[index] = next;
      return next;
    }
    return null;
  },
  deleteTask: (taskId: string) => {
    const nextTasks = taskState.tasks.filter((task) => task.id !== taskId);
    if (nextTasks.length === taskState.tasks.length) {
      return false;
    }
    taskState.tasks = nextTasks;
    return true;
  },
  deleteTasksByCourseId: (courseId: string) => {
    const before = taskState.tasks.length;
    taskState.tasks = taskState.tasks.filter((task) => task.courseId !== courseId);
    return before - taskState.tasks.length;
  },
};

export function useStore(): TaskState {
  return taskState;
}
