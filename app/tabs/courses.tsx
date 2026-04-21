import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { EmptyState } from "../../components/common/EmptyState";
import { InlineNotice, type InlineNoticeType } from "../../components/common/InlineNotice";
import { LoadingView } from "../../components/common/LoadingView";
import { CourseForm } from "../../components/courses/CourseForm";
import { CourseList } from "../../components/courses/CourseList";
import { DeleteCourseDialog } from "../../components/courses/DeleteCourseDialog";
import { useCourseActions } from "../../features/courses/useCourseActions";
import { selectCourseStats } from "../../features/courses/course.selectors";
import { useStore as useCourseStore } from "../../store/course-store";
import { useStore as useTaskStore } from "../../store/task-store";
import { hydrateCourses } from "../../services/course-service";
import { hydrateTasks } from "../../services/task-service";

export default function CoursesScreen() {
  const router = useRouter();
  const courseStore = useCourseStore();
  const taskStore = useTaskStore();
  const actions = useCourseActions(courseStore, taskStore);

  const [version, setVersion] = useState(0);
  const [formVisible, setFormVisible] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; type: InlineNoticeType } | null>(null);

  const courses = courseStore.courses;
  const tasks = taskStore.tasks;
  const isLoading = courseStore.isLoading || taskStore.isLoading;

  const courseStats = useMemo(() => selectCourseStats(courses, tasks), [courses, tasks, version]);
  const editingCourse = editingId ? courses.find((course) => course.id === editingId) : null;
  const deleteTarget = deleteTargetId ? courses.find((course) => course.id === deleteTargetId) : null;

  const refresh = () => setVersion((prev) => prev + 1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsBusy(true);
      const result = await hydrateCourses(courses);
      if (cancelled) return;
      if (!result.ok) {
        setNotice({ text: result.error, type: "error" });
      } else {
        courseStore.setCourses(result.courses);
        refresh();
        setNotice({ text: "课程数据已同步", type: "success" });
      }
      setIsBusy(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      let cancelled = false;
      void (async () => {
        const seedCourses = courseStore.courses;
        const seedTasks = taskStore.tasks;
        const seedCourseSignature = seedCourses.map((course) => `${course.id}:${course.updatedAt}`).join("|");
        const seedTaskSignature = seedTasks.map((task) => `${task.id}:${task.updatedAt}`).join("|");

        const [coursesResult, tasksResult] = await Promise.all([
          hydrateCourses(seedCourses),
          hydrateTasks(seedTasks),
        ]);

        if (cancelled) {
          return;
        }

        let hasUpdated = false;

        if (coursesResult.ok) {
          const nextCourseSignature = coursesResult.courses
            .map((course) => `${course.id}:${course.updatedAt}`)
            .join("|");
          if (nextCourseSignature !== seedCourseSignature) {
            courseStore.setCourses(coursesResult.courses);
            hasUpdated = true;
          }
        }

        if (tasksResult.ok) {
          const nextTaskSignature = tasksResult.tasks.map((task) => `${task.id}:${task.updatedAt}`).join("|");
          if (nextTaskSignature !== seedTaskSignature) {
            taskStore.setTasks(tasksResult.tasks);
            hasUpdated = true;
          }
        }

        if (hasUpdated) {
          refresh();
          setNotice({ text: "课程与任务数据已同步", type: "success" });
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [courseStore, taskStore]),
  );

  const openCreateForm = () => {
    setFormMode("create");
    setEditingId(null);
    setFormError(null);
    setFormVisible(true);
  };

  const openEditForm = (courseId: string) => {
    const exists = courses.some((course) => course.id === courseId);
    if (!exists) {
      setNotice({ text: "未找到该课程，可能已被删除。", type: "warning" });
      return;
    }
    setFormMode("edit");
    setEditingId(courseId);
    setFormError(null);
    setFormVisible(true);
  };

  const handleSubmitForm = (payload: { name: string; color: string }) => {
    if (isBusy) return;
    if (formMode === "create") {
      (async () => {
        setIsBusy(true);
        const result = await actions.createCourse(payload);
        if (!result.ok) {
          setFormError(result.error ?? "创建失败");
          setNotice({ text: result.error ?? "创建课程失败，请稍后重试。", type: "error" });
          setIsBusy(false);
          return;
        }
        setFormVisible(false);
        refresh();
        setNotice({ text: "课程创建成功，相关数据已同步。", type: "success" });
        setIsBusy(false);
      })();
      return;
    }

    if (!editingId) {
      setFormError("缺少待编辑课程");
      return;
    }
    (async () => {
      setIsBusy(true);
      const result = await actions.updateCourse({ id: editingId, name: payload.name, color: payload.color });
      if (!result.ok) {
        setFormError(result.error ?? "更新失败");
        setNotice({ text: result.error ?? "更新课程失败，请稍后重试。", type: "error" });
        setIsBusy(false);
        return;
      }
      setFormVisible(false);
      setEditingId(null);
      refresh();
      setNotice({ text: "课程更新成功，相关数据已同步。", type: "success" });
      setIsBusy(false);
    })();
  };

  const handleDeleteCourse = () => {
    if (isBusy) return;
    if (!deleteTargetId) {
      return;
    }
    const exists = courses.some((course) => course.id === deleteTargetId);
    if (!exists) {
      setDeleteTargetId(null);
      setNotice({ text: "未找到该课程，可能已被删除。", type: "warning" });
      return;
    }
    (async () => {
      setIsBusy(true);
      const result = await actions.deleteCourse(deleteTargetId);
      if (!result.ok) {
        setNotice({ text: result.error ?? "删除课程失败，请稍后重试。", type: "error" });
        setIsBusy(false);
        return;
      }
      setDeleteTargetId(null);
      refresh();
      setIsBusy(false);
      setNotice({ text: `课程已删除，并级联删除 ${result.deletedTaskCount} 个关联任务。`, type: "success" });
    })();
  };

  const handlePressCourse = (courseId: string) => {
    router.navigate({
      pathname: "/tabs/tasks",
      params: { courseId },
    });
  };

  if (isLoading) {
    return <LoadingView label="加载课程中..." />;
  }

  return (
    <View style={styles.page}>
      <Text style={styles.title}>课程管理</Text>
      {notice ? (
        <InlineNotice
          message={notice.text}
          type={notice.type}
          onClose={() => {
            setNotice(null);
          }}
        />
      ) : null}
      {isBusy ? <InlineNotice message="正在同步课程数据..." type="info" /> : null}

      {courseStats.length === 0 ? (
        <EmptyState
          title="暂无课程"
          description="创建课程后即可管理该课程下的所有任务。"
          actionLabel="创建课程"
          onActionPress={openCreateForm}
        />
      ) : (
        <CourseList
          courses={courseStats}
          onPress={handlePressCourse}
          onEdit={openEditForm}
          onDelete={setDeleteTargetId}
        />
      )}

      <Pressable style={styles.fab} onPress={openCreateForm}>
        <Text style={styles.fabText}>+ 课程</Text>
      </Pressable>

      <CourseForm
        visible={formVisible}
        mode={formMode}
        initialName={editingCourse?.name ?? ""}
        initialColor={editingCourse?.color ?? "#4F46E5"}
        error={formError}
        onClose={() => {
          setFormVisible(false);
          setFormError(null);
          setEditingId(null);
        }}
        onSubmit={handleSubmitForm}
      />

      <DeleteCourseDialog
        visible={Boolean(deleteTargetId)}
        courseName={deleteTarget?.name}
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={handleDeleteCourse}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    padding: 16,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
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
  fabText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
