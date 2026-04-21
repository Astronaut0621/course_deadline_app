import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { EmptyState } from "../../components/common/EmptyState";
import { LoadingView } from "../../components/common/LoadingView";
import { DeleteTaskDialog } from "../../components/tasks/DeleteTaskDialog";
import { TaskFilters } from "../../components/tasks/TaskFilters";
import { TaskList } from "../../components/tasks/TaskList";
import { TaskOperationNotice } from "../../components/tasks/TaskOperationNotice";
import {
  DEFAULT_TASK_FILTERS,
  TASK_FILTER_ALL,
  type TaskCourseFilter,
  type TaskFiltersState,
  type TaskPriorityFilter,
  type TaskStatusFilter,
} from "../../features/tasks/task.filters";
import { describeFilters, selectVisibleTaskListItems } from "../../features/tasks/task.selectors";
import { useTaskActions } from "../../features/tasks/useTaskActions";
import { hydrateTasks } from "../../services/task-service";
import { useStore as useCourseStore } from "../../store/course-store";
import type { TaskStatus } from "../../store/task-store";
import { useStore as useTaskStore } from "../../store/task-store";

type TasksScreenState = "LOADING" | "READY" | "ERROR";
type NoticeType = "success" | "error" | "info" | "warning";
type NoticeItem = { id: number; text: string; type: NoticeType };

export default function TasksScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ courseId?: string | string[] }>();
  const taskStore = useTaskStore();
  const courseStore = useCourseStore();
  const { saveTaskEdit, removeTask } = useTaskActions();

  const [filters, setFilters] = useState<TaskFiltersState>(DEFAULT_TASK_FILTERS);
  const [screenState, setScreenState] = useState<TasksScreenState>("LOADING");
  const [errorText, setErrorText] = useState("");
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [activeNotice, setActiveNotice] = useState<NoticeItem | null>(null);
  const [noticeQueue, setNoticeQueue] = useState<NoticeItem[]>([]);
  const latestAutoHintUpdatedAtRef = useRef<string | null>(null);
  const noticeIdRef = useRef(0);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tasks = taskStore.tasks;
  const courses = courseStore.courses;
  const isLoading = taskStore.isLoading || courseStore.isLoading || screenState === "LOADING";

  const routeCourseId = useMemo(() => {
    if (Array.isArray(params.courseId)) {
      return params.courseId[0] ?? "";
    }
    return params.courseId ?? "";
  }, [params.courseId]);

  const hydrate = async (seedTasks: typeof tasks) => {
    setScreenState("LOADING");
    const result = await hydrateTasks(seedTasks);
    if (!result.ok) {
      setErrorText(result.error || "任务加载失败");
      setScreenState("ERROR");
      return;
    }
    taskStore.setTasks(result.tasks);
    setScreenState("READY");
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await hydrateTasks(tasks);
      if (cancelled) return;
      if (!result.ok) {
        setErrorText(result.error || "任务加载失败");
        setScreenState("ERROR");
      } else {
        taskStore.setTasks(result.tasks);
        setScreenState("READY");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!routeCourseId) {
      setFilters((prev) => {
        if (prev.courseId === TASK_FILTER_ALL) {
          return prev;
        }
        return { ...prev, courseId: TASK_FILTER_ALL };
      });
      return;
    }
    const hasCourse = courses.some((course) => course.id === routeCourseId);
    if (!hasCourse) {
      return;
    }
    setFilters((prev) => {
      if (prev.courseId === routeCourseId) {
        return prev;
      }
      return { ...prev, courseId: routeCourseId };
    });
  }, [courses, routeCourseId]);

  const listResult = useMemo(() => {
    return selectVisibleTaskListItems(tasks, courses, filters);
  }, [tasks, courses, filters]);

  const latestUpdatedAt = useMemo(() => {
    let max = "";
    for (const task of tasks) {
      if (task.updatedAt > max) {
        max = task.updatedAt;
      }
    }
    return max;
  }, [tasks]);

  const deleteTarget = deleteTargetId ? listResult.items.find((item) => item.id === deleteTargetId) : null;
  const hasNoCourse = courses.length === 0;
  const hasNoTask = listResult.totalCount === 0;
  const hasNoFilterResult = listResult.totalCount > 0 && listResult.filteredCount === 0;

  const handleCourseFilterChange = (courseId: TaskCourseFilter) => {
    setFilters((prev) => ({ ...prev, courseId }));
  };

  const handleStatusFilterChange = (status: TaskStatusFilter) => {
    setFilters((prev) => ({ ...prev, status }));
  };

  const handlePriorityFilterChange = (priority: TaskPriorityFilter) => {
    setFilters((prev) => ({ ...prev, priority }));
  };

  const handlePressTask = (taskId: string) => {
    router.push({ pathname: "/task-form", params: { taskId } });
  };

  const enqueueNotice = (text: string, type: NoticeType = "info") => {
    setNoticeQueue((prev) => {
      const last = prev[prev.length - 1];
      if (last?.text === text && last.type === type) {
        return prev;
      }
      const nextId = noticeIdRef.current + 1;
      noticeIdRef.current = nextId;
      return [...prev, { id: nextId, text, type }];
    });
  };

  useFocusEffect(
    React.useCallback(() => {
      let cancelled = false;
      void (async () => {
        const seedTasks = taskStore.tasks;
        const seedSignature = seedTasks.map((task) => `${task.id}:${task.updatedAt}`).join("|");
        const result = await hydrateTasks(seedTasks);
        if (cancelled || !result.ok) {
          return;
        }
        const nextSignature = result.tasks.map((task) => `${task.id}:${task.updatedAt}`).join("|");
        if (nextSignature !== seedSignature) {
          taskStore.setTasks(result.tasks);
          enqueueNotice("已同步最新任务改动", "info");
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [taskStore]),
  );

  useEffect(() => {
    if (activeNotice || noticeQueue.length === 0) {
      return;
    }
    const [next, ...rest] = noticeQueue;
    setActiveNotice(next);
    setNoticeQueue(rest);
  }, [activeNotice, noticeQueue]);

  useEffect(() => {
    if (!activeNotice) {
      return;
    }
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setActiveNotice((prev) => (prev?.id === activeNotice.id ? null : prev));
    }, 2000);
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, [activeNotice]);

  useEffect(() => {
    if (screenState !== "READY" || !latestUpdatedAt || isBusy) {
      return;
    }
    if (latestUpdatedAt === latestAutoHintUpdatedAtRef.current) {
      return;
    }
    const updatedMs = new Date(latestUpdatedAt).getTime();
    if (!Number.isFinite(updatedMs)) {
      latestAutoHintUpdatedAtRef.current = latestUpdatedAt;
      return;
    }
    const justUpdated = Date.now() - updatedMs <= 15_000;
    if (justUpdated) {
      enqueueNotice("已自动同步最新任务数据", "info");
    }
    latestAutoHintUpdatedAtRef.current = latestUpdatedAt;
  }, [isBusy, latestUpdatedAt, screenState]);

  const handleMarkCompleted = async (taskId: string) => {
    await handleChangeStatus(taskId, "COMPLETED");
  };

  const handleChangeStatus = async (taskId: string, status: TaskStatus) => {
    if (isBusy) return;
    const target = tasks.find((task) => task.id === taskId);
    if (!target) {
      enqueueNotice("未找到任务，可能已被删除，请刷新后重试。", "error");
      return;
    }
    if (target.status === status) {
      return;
    }

    setIsBusy(true);
    setBusyTaskId(taskId);
    const result = await saveTaskEdit(taskId, {
      title: target.title,
      description: target.description,
      attachments: target.attachments,
      courseId: target.courseId,
      dueAt: target.dueAt,
      priority: target.priority,
      status,
    });
    if (!result.ok) {
      enqueueNotice(result.error || "状态更新失败，请重试", "error");
      setIsBusy(false);
      setBusyTaskId(null);
      return;
    }
    setIsBusy(false);
    setBusyTaskId(null);
    enqueueNotice("任务状态已更新并同步", "success");
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId || isBusy) return;
    setIsBusy(true);
    setBusyTaskId(deleteTargetId);
    const result = await removeTask(deleteTargetId);
    if (!result.ok) {
      enqueueNotice(result.error || "删除失败，请稍后重试", "error");
      setIsBusy(false);
      setBusyTaskId(null);
      return;
    }
    setDeleteTargetId(null);
    setIsBusy(false);
    setBusyTaskId(null);
    enqueueNotice("任务已删除并同步", "success");
  };

  if (isLoading) {
    return <LoadingView label="加载任务中..." />;
  }

  if (screenState === "ERROR") {
    return (
      <View style={styles.page}>
        <EmptyState
          title="任务加载失败"
          description={errorText || "无法读取任务数据，请稍后重试。"}
          actionLabel="重试"
          onActionPress={() => {
            setErrorText("");
            void hydrate(tasks);
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <Text style={styles.title}>任务管理</Text>
      <Text style={styles.meta}>当前筛选：{describeFilters(filters)}</Text>

      <TaskFilters
        filters={filters}
        courses={courses}
        onCourseChange={handleCourseFilterChange}
        onStatusChange={handleStatusFilterChange}
        onPriorityChange={handlePriorityFilterChange}
      />

      {listResult.orphanCount > 0 ? (
        <Text style={styles.warning}>已过滤 {listResult.orphanCount} 条缺少课程关联的任务</Text>
      ) : null}
      {activeNotice ? (
        <TaskOperationNotice
          message={activeNotice.text}
          type={activeNotice.type}
          onClose={() => {
            setActiveNotice(null);
          }}
        />
      ) : null}
      {isBusy ? <TaskOperationNotice message="正在同步任务数据..." type="info" /> : null}

      {hasNoCourse ? (
        <EmptyState
          title="暂无课程"
          description="任务必须归属课程，请先创建课程后再新建任务。"
          actionLabel="去课程页"
          onActionPress={() => router.navigate("/tabs/courses")}
        />
      ) : hasNoTask ? (
        <EmptyState
          title="暂无任务"
          description="创建后可在此集中管理任务状态与截止时间。"
          actionLabel="创建任务"
          onActionPress={() => router.push("/task-form")}
        />
      ) : hasNoFilterResult ? (
        <EmptyState
          title="无匹配任务"
          description="请调整课程、状态或优先级筛选条件。"
          actionLabel="清空筛选"
          onActionPress={() => setFilters({ ...DEFAULT_TASK_FILTERS, courseId: routeCourseId || TASK_FILTER_ALL })}
        />
      ) : (
        <TaskList
          tasks={listResult.items}
          disabled={isBusy}
          activeTaskId={busyTaskId}
          onPressTask={handlePressTask}
          onCompleteTask={handleMarkCompleted}
          onChangeTaskStatus={handleChangeStatus}
          onDeleteTask={setDeleteTargetId}
        />
      )}

      <Pressable
        style={[styles.fab, hasNoCourse || isBusy ? styles.fabDisabled : null]}
        disabled={hasNoCourse || isBusy}
        onPress={() => {
          if (hasNoCourse) {
            enqueueNotice("请先创建至少一门课程，再创建任务。", "warning");
            return;
          }
          router.push("/task-form");
        }}
      >
        <Text style={styles.fabText}>+ 任务</Text>
      </Pressable>

      <DeleteTaskDialog
        visible={Boolean(deleteTargetId)}
        taskTitle={deleteTarget?.title}
        confirming={isBusy && Boolean(deleteTargetId)}
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    padding: 16,
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
  },
  meta: {
    fontSize: 12,
    color: "#6B7280",
  },
  warning: {
    fontSize: 12,
    color: "#B45309",
  },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 18,
    backgroundColor: "#111827",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  fabDisabled: {
    opacity: 0.65,
  },
  fabText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
