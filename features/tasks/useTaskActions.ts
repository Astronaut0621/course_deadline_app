import { useStore as useTaskStore } from "../../store/task-store";
import { persistCreatedTask, persistDeletedTask, persistEditedTask } from "../../services/task-service";
import type { TaskAttachment } from "../../store/task-store";

type EditTaskPatch = {
  title: string;
  description: string;
  attachments: TaskAttachment[];
  courseId: string;
  dueAt: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
};

export function useTaskActions() {
  const { tasks, createTask, updateTask, deleteTask } = useTaskStore();

  const saveTaskEdit = async (taskId: string, patch: EditTaskPatch) => {
    return persistEditedTask({
      taskId,
      patch,
      tasks,
      updateTask,
    });
  };

  const removeTask = async (taskId: string) => {
    return persistDeletedTask({
      taskId,
      tasks,
      deleteTask,
    });
  };

  const saveNewTask = async (payload: {
    title: string;
    description: string;
    attachments: TaskAttachment[];
    courseId: string;
    dueAt: string;
    priority: "LOW" | "MEDIUM" | "HIGH";
    status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  }) => {
    return persistCreatedTask({
      payload,
      tasks,
      createTask,
    });
  };

  return {
    saveNewTask,
    saveTaskEdit,
    removeTask,
  };
}
