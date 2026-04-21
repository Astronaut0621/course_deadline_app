import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { CourseProgressList } from "../../components/home/CourseProgressList";
import { HomeNotice } from "../../components/home/HomeNotice";
import { StatsGrid } from "../../components/home/StatsGrid";
import { UpcomingTaskList } from "../../components/home/UpcomingTaskList";
import { WelcomeBanner } from "../../components/home/WelcomeBanner";
import { EmptyState } from "../../components/common/EmptyState";
import { LoadingView } from "../../components/common/LoadingView";
import { TASK_PRIORITY_LABELS } from "../../constants/task-priority";
import { TASK_STATUS_LABELS } from "../../constants/task-status";
import { useStore as useAuthStore } from "../../store/auth-store";
import { useStore as useCourseStore } from "../../store/course-store";
import { useStore as useTaskStore } from "../../store/task-store";
import { selectCourseProgress } from "../../features/courses/course.selectors";
import {
  selectCompletedTasks,
  selectDueInSevenDaysCount,
  selectIncompleteTasks,
  selectUpcomingTasks,
} from "../../features/tasks/task.selectors";
import { formatDate, formatDueAt, getRemainingText } from "../../utils/task-date";
import { hydrateCourses } from "../../services/course-service";
import { hydrateTasks } from "../../services/task-service";

type HomeState = "LOADING" | "READY" | "EMPTY_NO_COURSE" | "EMPTY_NO_TASK" | "ERROR";

function resolveDisplayName(user: unknown): string {
  if (!user || typeof user !== "object") {
    return "同学";
  }

  const candidate = user as Record<string, unknown>;
  const name = typeof candidate.name === "string" ? candidate.name.trim() : "";
  if (name) {
    return name;
  }

  const nickname = typeof candidate.nickname === "string" ? candidate.nickname.trim() : "";
  if (nickname) {
    return nickname;
  }

  return "同学";
}

export default function HomeScreen() {
  const router = useRouter();
  const taskStore = useTaskStore();
  const courseStore = useCourseStore();
  const { tasks, isLoading: isTaskLoading } = taskStore;
  const { courses, isLoading: isCourseLoading } = courseStore;
  const { currentUser } = useAuthStore();
  const [syncNotice, setSyncNotice] = useState("");
  const isLoading = isTaskLoading || isCourseLoading;

  const courseMap = new Map(courses.map((course) => [course.id, course]));
  const validTasks = tasks.filter((task) => courseMap.has(task.courseId));
  const orphanTaskCount = tasks.length - validTasks.length;
  const incompleteTasks = selectIncompleteTasks(validTasks);
  const completedTasks = selectCompletedTasks(validTasks);
  const inSevenDaysCount = selectDueInSevenDaysCount(validTasks);
  const upcomingRaw = selectUpcomingTasks(validTasks, 5);
  const upcomingTasks = upcomingRaw
    .filter((task) => courseMap.has(task.courseId))
    .map((task) => ({
    id: task.id,
    title: task.title,
    courseName: courseMap.get(task.courseId)?.name ?? "Unknown Course",
    deadlineText: formatDueAt(task.dueAt) || task.dueAt,
    remainingText: getRemainingText(task.dueAt) || "截止时间不可用",
    priority: TASK_PRIORITY_LABELS[task.priority],
    status: TASK_STATUS_LABELS[task.status],
  }));
  const invalidUpcomingCount = upcomingRaw.length - upcomingTasks.length;
  const hasInvalidTask = tasks.some((task) => !task.id || !task.courseId || !task.dueAt);
  const hasInvalidCourse = courses.some((course) => !course.id || !course.name || !course.color);

  const courseProgress = selectCourseProgress(courses, validTasks).map((item) => ({
    id: item.id,
    name: item.name,
    color: item.color,
    totalTasks: item.totalTasks,
    completedTasks: item.completedTasks,
  }));

  const welcomeData = {
    username: resolveDisplayName(currentUser),
    formattedDate: formatDate(new Date()),
    message: "今天也把截止时间稳稳拿下。",
  };

  const stats = [
    { label: "总任务", value: String(validTasks.length) },
    { label: "待完成", value: String(incompleteTasks.length) },
    { label: "已完成", value: String(completedTasks.length) },
    { label: "7天内到期", value: String(inSevenDaysCount) },
  ];

  const latestUpdatedAt = validTasks.reduce((latest, task) => (task.updatedAt > latest ? task.updatedAt : latest), "");
  const latestUpdatedLabel = latestUpdatedAt ? new Date(latestUpdatedAt).toLocaleString("zh-CN") : "暂无";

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

        let changed = false;

        if (coursesResult.ok) {
          const nextCourseSignature = coursesResult.courses
            .map((course) => `${course.id}:${course.updatedAt}`)
            .join("|");
          if (nextCourseSignature !== seedCourseSignature) {
            courseStore.setCourses(coursesResult.courses);
            changed = true;
          }
        }

        if (tasksResult.ok) {
          const nextTaskSignature = tasksResult.tasks.map((task) => `${task.id}:${task.updatedAt}`).join("|");
          if (nextTaskSignature !== seedTaskSignature) {
            taskStore.setTasks(tasksResult.tasks);
            changed = true;
          }
        }

        if (changed) {
          setSyncNotice("首页已同步最新数据");
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [courseStore, taskStore]),
  );

  useEffect(() => {
    if (!latestUpdatedAt) {
      return;
    }
    setSyncNotice("首页数据已自动同步");
    const timerId = setTimeout(() => {
      setSyncNotice("");
    }, 1500);
    return () => {
      clearTimeout(timerId);
    };
  }, [latestUpdatedAt]);

  let homeState: HomeState = "READY";
  if (isLoading) {
    homeState = "LOADING";
  } else if (hasInvalidCourse || hasInvalidTask) {
    homeState = "ERROR";
  } else if (courses.length === 0) {
    homeState = "EMPTY_NO_COURSE";
  } else if (validTasks.length === 0) {
    homeState = "EMPTY_NO_TASK";
  }

  if (homeState === "LOADING") {
    return <LoadingView label="首页数据加载中..." />;
  }

  if (homeState === "EMPTY_NO_COURSE") {
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <WelcomeBanner
          username={welcomeData.username}
          formattedDate={welcomeData.formattedDate}
          message={welcomeData.message}
        />
        <HomeNotice message={`最新任务更新时间：${latestUpdatedLabel}`} type="info" />
        {orphanTaskCount > 0 ? <HomeNotice message={`已过滤 ${orphanTaskCount} 条未绑定课程任务`} type="warning" /> : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>统计概览</Text>
          <StatsGrid stats={stats} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>最近截止任务</Text>
          <EmptyState
            title="还没有可展示任务"
            description="先创建课程后，才能创建并展示任务。"
            actionLabel="去任务页"
            onActionPress={() => {
              router.navigate("/tabs/tasks");
            }}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>课程进度</Text>
          <EmptyState
            title="暂无课程"
            description="创建至少一门课程后，这里会显示每门课的完成比例。"
            actionLabel="去课程页"
            onActionPress={() => {
              router.navigate("/tabs/courses");
            }}
          />
        </View>
      </ScrollView>
    );
  }

  if (homeState === "EMPTY_NO_TASK") {
    // 无任务时仍展示首页四区块，保证信息中枢结构完整。
    return (
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <WelcomeBanner
          username={welcomeData.username}
          formattedDate={welcomeData.formattedDate}
          message={welcomeData.message}
        />
        <HomeNotice message={`最新任务更新时间：${latestUpdatedLabel}`} type="info" />
        {orphanTaskCount > 0 ? <HomeNotice message={`已过滤 ${orphanTaskCount} 条未绑定课程任务`} type="warning" /> : null}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>统计概览</Text>
          <StatsGrid stats={stats} />
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>最近截止任务</Text>
          <EmptyState
            title="暂无任务"
            description="创建第一个任务后，这里会显示最近截止项。"
            actionLabel="去任务页"
            onActionPress={() => {
              router.navigate("/tabs/tasks");
            }}
          />
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>课程进度</Text>
          <CourseProgressList courses={courseProgress} />
        </View>
      </ScrollView>
    );
  }

  if (homeState === "ERROR") {
    const hasInvalidCourseData = hasInvalidCourse;
    const errorDescription = hasInvalidCourseData
      ? "检测到课程数据异常，请先在课程页处理后返回。"
      : "检测到任务数据异常，请先在任务页处理后返回。";
    const errorActionLabel = hasInvalidCourseData ? "去课程页" : "去任务页";
    return (
      <View style={styles.centeredState}>
        <EmptyState
          title="首页数据异常"
          description={errorDescription}
          actionLabel={errorActionLabel}
          onActionPress={() => {
            router.navigate(hasInvalidCourseData ? "/tabs/courses" : "/tabs/tasks");
          }}
        />
      </View>
    );
  }

  const handleTaskPress = (taskId: string) => {
    router.push({
      pathname: "/task-form",
      params: {
        taskId,
      },
    });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <WelcomeBanner
        username={welcomeData.username}
        formattedDate={welcomeData.formattedDate}
        message={welcomeData.message}
      />
      <HomeNotice message={`最新任务更新时间：${latestUpdatedLabel}`} type="info" />
      {syncNotice ? <HomeNotice message={syncNotice} type="success" /> : null}
      {orphanTaskCount > 0 ? <HomeNotice message={`已过滤 ${orphanTaskCount} 条未绑定课程任务`} type="warning" /> : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>统计概览</Text>
        <StatsGrid stats={stats} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>最近截止任务</Text>
        {invalidUpcomingCount > 0 ? <HomeNotice message={`已过滤 ${invalidUpcomingCount} 条缺少课程关联的任务`} type="warning" /> : null}
        {upcomingTasks.length === 0 ? (
          <EmptyState
            title="最近任务为空"
            description="当前没有未完成任务，去任务页创建或调整任务吧。"
            actionLabel="去任务页"
            onActionPress={() => {
              router.navigate("/tabs/tasks");
            }}
          />
        ) : (
          <UpcomingTaskList tasks={upcomingTasks} onTaskPress={handleTaskPress} />
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>课程进度</Text>
        <CourseProgressList courses={courseProgress} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
    backgroundColor: "#F3F4F6",
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  centeredState: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: "#F3F4F6",
  },
});
