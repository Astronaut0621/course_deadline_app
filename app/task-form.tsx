import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { EmptyState } from "../components/common/EmptyState";
import { InlineNotice } from "../components/common/InlineNotice";
import { LoadingView } from "../components/common/LoadingView";
import {
  useStore as useTaskStore,
  type TaskAttachment,
  type TaskPriority,
  type TaskStatus,
} from "../store/task-store";
import { useStore as useCourseStore } from "../store/course-store";
import { useTaskActions } from "../features/tasks/useTaskActions";
import { useConfirmExit } from "../hooks/useConfirmExit";
import { TASK_PRIORITY_LABELS, TASK_PRIORITY_OPTIONS } from "../constants/task-priority";
import { TASK_STATUS_LABELS, TASK_STATUS_OPTIONS } from "../constants/task-status";
import type { TaskActionErrorCode } from "../constants/task-error-codes";

type FormScreenState =
  | "LOADING"
  | "READY"
  | "SUBMITTING"
  | "DELETING"
  | "VALIDATION_ERROR"
  | "SUBMIT_FAILED";

type FormValues = {
  title: string;
  description: string;
  attachments: TaskAttachment[];
  courseId: string;
  dueAt: string;
  priority: string;
  status: string;
};

type CreateFieldErrors = {
  title: string;
  courseId: string;
  dueAt: string;
};

type DueAtParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

type DueAtQuickOption = {
  label: string;
  value: string;
};

type WheelColumnProps = {
  label: string;
  values: number[];
  selectedValue: number;
  onSelect: (value: number) => void;
  disabled: boolean;
};

const EMPTY_FORM: FormValues = {
  title: "",
  description: "",
  attachments: [],
  courseId: "",
  dueAt: "",
  priority: "MEDIUM",
  status: "NOT_STARTED",
};

const EMPTY_CREATE_FIELD_ERRORS: CreateFieldErrors = {
  title: "",
  courseId: "",
  dueAt: "",
};

const VALIDATION_ERROR_MESSAGES = {
  titleRequired: "校验失败：请输入任务标题",
  courseRequired: "校验失败：请选择所属课程",
  dueAtRequired: "校验失败：请选择截止时间",
} as const;

type SubmitFailureAction = "CREATE" | "EDIT" | "DELETE";

type SubmitFailurePayload = {
  errorCode?: TaskActionErrorCode;
  error?: string;
};

const UNEXPECTED_FAILURE_DEDUPE_WINDOW_MS = 5_000;
const unexpectedFailureLastSeenAtByKey = new Map<string, number>();
const WHEEL_ITEM_HEIGHT = 36;
const WHEEL_VISIBLE_ROWS = 5;
const WHEEL_PADDING_HEIGHT = Math.floor(WHEEL_VISIBLE_ROWS / 2) * WHEEL_ITEM_HEIGHT;

function normalizeUnexpectedFailurePayload(
  action: SubmitFailureAction,
  payload: SubmitFailurePayload,
): { action: SubmitFailureAction; errorCode: string; rawError: string } {
  return {
    action,
    errorCode: payload.errorCode ?? "MISSING_ERROR_CODE",
    rawError: payload.error ?? "",
  };
}

function createUnexpectedFailureDedupeKey(normalized: {
  action: SubmitFailureAction;
  errorCode: string;
  rawError: string;
}): string {
  const rawErrorKey = normalized.rawError.length > 160 ? normalized.rawError.slice(0, 160) : normalized.rawError;
  return `${normalized.action}|${normalized.errorCode}|${rawErrorKey}`;
}

function recordUnexpectedSubmitFailure(action: SubmitFailureAction, payload: SubmitFailurePayload): void {
  const normalized = normalizeUnexpectedFailurePayload(action, payload);

  if (
    normalized.errorCode === "STORAGE_WRITE_FAILED" ||
    normalized.errorCode === "TASK_NOT_FOUND" ||
    normalized.errorCode === "VALIDATION_FAILED" ||
    normalized.errorCode === "UNKNOWN_ERROR"
  ) {
    return;
  }

  const now = Date.now();
  const key = createUnexpectedFailureDedupeKey(normalized);
  const lastSeenAt = unexpectedFailureLastSeenAtByKey.get(key);
  if (lastSeenAt !== undefined && now - lastSeenAt < UNEXPECTED_FAILURE_DEDUPE_WINDOW_MS) {
    return;
  }
  unexpectedFailureLastSeenAtByKey.set(key, now);

  if (unexpectedFailureLastSeenAtByKey.size > 50) {
    for (const [existingKey, existingSeenAt] of unexpectedFailureLastSeenAtByKey.entries()) {
      if (now - existingSeenAt > UNEXPECTED_FAILURE_DEDUPE_WINDOW_MS * 2) {
        unexpectedFailureLastSeenAtByKey.delete(existingKey);
      }
    }
  }

  // Keep user-facing message unchanged while retaining raw failure context for debugging.
  console.warn("[TaskForm] unexpected submit failure code", normalized);
}

function mapSubmitFailedMessageBySource(
  action: SubmitFailureAction,
  errorCode?: TaskActionErrorCode,
): string {
  const prefix = action === "DELETE" ? "删除失败：" : "保存失败：";
  if (errorCode === "STORAGE_WRITE_FAILED") {
    return `${prefix}本地存储写入失败，请稍后重试`;
  }
  if (errorCode === "TASK_NOT_FOUND") {
    return `${prefix}任务不存在，无法继续操作`;
  }
  if (errorCode === "VALIDATION_FAILED") {
    return `${prefix}提交数据校验失败，请检查后重试`;
  }
  if (errorCode === "UNKNOWN_ERROR") {
    return `${prefix}操作未完成，请稍后重试`;
  }

  return `${prefix}操作未完成，请稍后重试`;
}

function toDueAtParts(date: Date): DueAtParts {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

const MAX_ATTACHMENT_SIZE_BYTES = 3 * 1024 * 1024;
const MAX_ATTACHMENT_COUNT = 5;

function formatAttachmentSize(size: number): string {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("附件读取失败"));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error("附件读取失败"));
    reader.readAsDataURL(file);
  });
}

function guessFileExtension(mimeType: string): string {
  if (mimeType.startsWith("image/")) {
    return mimeType.split("/")[1] || "jpg";
  }
  if (mimeType === "application/pdf") {
    return "pdf";
  }
  if (mimeType.includes("word")) {
    return "docx";
  }
  if (mimeType.includes("excel")) {
    return "xlsx";
  }
  if (mimeType.includes("powerpoint")) {
    return "pptx";
  }
  return "bin";
}

function WheelColumn({ label, values, selectedValue, onSelect, disabled }: WheelColumnProps) {
  const selectedIndex = Math.max(
    0,
    values.findIndex((value) => value === selectedValue),
  );

  return (
    <View style={styles.wheelColumn}>
      <Text style={styles.wheelLabel}>{label}</Text>
      <View style={[styles.wheelViewport, disabled ? styles.actionAreaDisabled : null]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          snapToInterval={WHEEL_ITEM_HEIGHT}
          decelerationRate="fast"
          contentContainerStyle={styles.wheelContent}
          contentOffset={{ x: 0, y: selectedIndex * WHEEL_ITEM_HEIGHT }}
          onMomentumScrollEnd={(event) => {
            const nextIndex = Math.round(event.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT);
            const safeIndex = Math.min(Math.max(nextIndex, 0), values.length - 1);
            const nextValue = values[safeIndex];
            if (nextValue !== undefined && nextValue !== selectedValue) {
              onSelect(nextValue);
            }
          }}
          scrollEnabled={!disabled}
        >
          {values.map((value) => {
            const selected = value === selectedValue;
            return (
              <View key={`${label}-${value}`} style={styles.wheelItem}>
                <Text style={[styles.wheelItemText, selected ? styles.wheelItemTextSelected : null]}>
                  {value.toString().padStart(2, "0")}
                </Text>
              </View>
            );
          })}
        </ScrollView>
        <View pointerEvents="none" style={styles.wheelSelectionIndicator} />
      </View>
    </View>
  );
}

export default function TaskFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ taskId?: string | string[] }>();
  const { tasks, isLoading: taskLoading } = useTaskStore();
  const { courses, isLoading: courseLoading } = useCourseStore();
  const { saveNewTask, saveTaskEdit, removeTask } = useTaskActions();
  const [screenState, setScreenState] = useState<FormScreenState>("LOADING");
  const [errorText, setErrorText] = useState("");
  const [titleInput, setTitleInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");
  const [attachmentsInput, setAttachmentsInput] = useState<TaskAttachment[]>([]);
  const [courseIdInput, setCourseIdInput] = useState("");
  const [dueAtInput, setDueAtInput] = useState("");
  const [priorityInput, setPriorityInput] = useState<TaskPriority>("MEDIUM");
  const [statusInput, setStatusInput] = useState<TaskStatus>("NOT_STARTED");
  const [createFieldErrors, setCreateFieldErrors] = useState<CreateFieldErrors>(
    EMPTY_CREATE_FIELD_ERRORS,
  );
  const [editFieldErrors, setEditFieldErrors] = useState<CreateFieldErrors>(
    EMPTY_CREATE_FIELD_ERRORS,
  );
  const [allowLeave, setAllowLeave] = useState(false);
  const now = useMemo(() => new Date(), []);
  const [showDueAtSelector, setShowDueAtSelector] = useState(false);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [previewImageAttachment, setPreviewImageAttachment] = useState<TaskAttachment | null>(null);
  const [dueAtParts, setDueAtParts] = useState<DueAtParts>(() => toDueAtParts(now));

  const taskId = useMemo(() => {
    if (Array.isArray(params.taskId)) {
      return params.taskId[0];
    }
    return params.taskId;
  }, [params.taskId]);

  const editingTask = useMemo(() => {
    if (!taskId) {
      return null;
    }
    return tasks.find((task) => task.id === taskId) ?? null;
  }, [taskId, tasks]);

  const formValues = useMemo<FormValues>(() => {
    if (!editingTask) {
      return EMPTY_FORM;
    }
    return {
      title: editingTask.title,
      description: "description" in editingTask ? String(editingTask.description ?? "") : "",
      attachments: Array.isArray(editingTask.attachments) ? editingTask.attachments : [],
      courseId: editingTask.courseId,
      dueAt: editingTask.dueAt,
      priority: editingTask.priority,
      status: editingTask.status,
    };
  }, [editingTask]);

  useEffect(() => {
    setTitleInput(formValues.title);
    setDescriptionInput(formValues.description);
    setAttachmentsInput(formValues.attachments);
    setCourseIdInput(formValues.courseId);
    setDueAtInput(formValues.dueAt);
    setPriorityInput(formValues.priority as TaskPriority);
    setStatusInput(formValues.status as TaskStatus);
    if (formValues.dueAt) {
      const parsed = new Date(formValues.dueAt);
      if (!Number.isNaN(parsed.getTime())) {
        setDueAtParts(toDueAtParts(parsed));
      }
    } else {
      setDueAtParts(toDueAtParts(now));
    }
    setAllowLeave(false);
  }, [formValues.attachments, formValues.courseId, formValues.description, formValues.dueAt, formValues.title, now]);

  const hasUnsavedChanges = useMemo(() => {
    return (
      titleInput !== formValues.title ||
      descriptionInput !== formValues.description ||
      JSON.stringify(attachmentsInput) !== JSON.stringify(formValues.attachments) ||
      courseIdInput !== formValues.courseId ||
      dueAtInput !== formValues.dueAt ||
      priorityInput !== formValues.priority ||
      statusInput !== formValues.status
    );
  }, [attachmentsInput, courseIdInput, descriptionInput, dueAtInput, formValues.attachments, formValues.courseId, formValues.description, formValues.dueAt, formValues.priority, formValues.status, formValues.title, priorityInput, statusInput, titleInput]);

  const isBusy = screenState === "SUBMITTING" || screenState === "DELETING";
  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) {
      return;
    }
    if (attachmentsInput.length >= MAX_ATTACHMENT_COUNT) {
      setErrorText(`最多只能添加 ${MAX_ATTACHMENT_COUNT} 个附件`);
      return;
    }

    const availableSlots = MAX_ATTACHMENT_COUNT - attachmentsInput.length;
    const selectedFiles = files.slice(0, availableSlots);
    setIsUploadingAttachment(true);
    try {
      const nextAttachments: TaskAttachment[] = [];
      for (const file of selectedFiles) {
        if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
          setErrorText(`文件 ${file.name} 超过 3MB，已跳过`);
          continue;
        }
        const dataUrl = await fileToDataUrl(file);
        nextAttachments.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          dataUrl,
          createdAt: new Date().toISOString(),
        });
      }
      if (nextAttachments.length > 0) {
        setAttachmentsInput((prev) => [...prev, ...nextAttachments]);
        setErrorText("");
      }
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const handleWebFileInput = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files ? Array.from(event.target.files) : [];
    await handleFilesSelected(selected);
    event.target.value = "";
  };

  const handleNativePickFiles = async () => {
    if (isBusy || isUploadingAttachment) {
      return;
    }
    if (attachmentsInput.length >= MAX_ATTACHMENT_COUNT) {
      setErrorText(`最多只能添加 ${MAX_ATTACHMENT_COUNT} 个附件`);
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      multiple: true,
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    const availableSlots = MAX_ATTACHMENT_COUNT - attachmentsInput.length;
    const assets = result.assets.slice(0, availableSlots);
    setIsUploadingAttachment(true);
    try {
      const nextAttachments: TaskAttachment[] = [];
      for (const asset of assets) {
        const fileSize = asset.size ?? 0;
        if (fileSize > MAX_ATTACHMENT_SIZE_BYTES) {
          setErrorText(`文件 ${asset.name} 超过 3MB，已跳过`);
          continue;
        }
        const mimeType = asset.mimeType || "application/octet-stream";
        const base64 = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        nextAttachments.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: asset.name,
          mimeType,
          size: fileSize,
          dataUrl: `data:${mimeType};base64,${base64}`,
          createdAt: new Date().toISOString(),
        });
      }
      if (nextAttachments.length > 0) {
        setAttachmentsInput((prev) => [...prev, ...nextAttachments]);
        setErrorText("");
      }
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const removeAttachment = (attachmentId: string) => {
    setAttachmentsInput((prev) => prev.filter((attachment) => attachment.id !== attachmentId));
  };

  const openAttachment = async (attachment: TaskAttachment) => {
    try {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.open(attachment.dataUrl, "_blank", "noopener,noreferrer");
        return;
      }
      const separatorIndex = attachment.dataUrl.indexOf(",");
      if (separatorIndex < 0) {
        throw new Error("INVALID_DATA_URL");
      }
      const base64Content = attachment.dataUrl.slice(separatorIndex + 1);
      const cacheDirectory = FileSystem.cacheDirectory;
      if (!cacheDirectory) {
        throw new Error("CACHE_DIRECTORY_UNAVAILABLE");
      }
      const extension = guessFileExtension(attachment.mimeType);
      const fileUri = `${cacheDirectory}task-attachment-${attachment.id}.${extension}`;
      await FileSystem.writeAsStringAsync(fileUri, base64Content, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await Linking.openURL(fileUri);
    } catch {
      setErrorText(`无法打开附件：${attachment.name}`);
    }
  };

  const hasNoCourse = courses.length === 0;
  const editingCourseMissing = Boolean(taskId && editingTask && !courses.some((course) => course.id === editingTask.courseId));
  useConfirmExit({
    enabled: !allowLeave && !isBusy && screenState !== "LOADING" && hasUnsavedChanges,
  });

  useEffect(() => {
    if (taskLoading || courseLoading) {
      setScreenState("LOADING");
      return;
    }

    if (taskId && !editingTask) {
      setErrorText("任务不存在，正在返回任务页。");
      setAllowLeave(true);
      router.navigate("/tabs/tasks");
      return;
    }

    setScreenState("READY");
  }, [courseLoading, editingTask, router, taskId, taskLoading]);

  useEffect(() => {
    if (!editingCourseMissing) {
      return;
    }
    setErrorText("原所属课程已被删除，请重新选择课程后再保存。");
    if (!courses.some((course) => course.id === courseIdInput)) {
      setCourseIdInput("");
    }
    setEditFieldErrors((prev) => ({
      ...prev,
      courseId: "校验失败：请选择所属课程",
    }));
  }, [courseIdInput, courses, editingCourseMissing]);

  const handleSaveEdit = async () => {
    const nextErrors: CreateFieldErrors = {
      title: "",
      courseId: "",
      dueAt: "",
    };
    setEditFieldErrors(nextErrors);
    setErrorText("");

    if (!taskId || !editingTask) {
      setErrorText("任务不存在，正在返回任务页。");
      setAllowLeave(true);
      router.navigate("/tabs/tasks");
      return;
    }

    const trimmedTitle = titleInput.trim();
    if (!trimmedTitle) {
      nextErrors.title = VALIDATION_ERROR_MESSAGES.titleRequired;
      setEditFieldErrors(nextErrors);
      setScreenState("VALIDATION_ERROR");
      return;
    }

    if (!courseIdInput) {
      nextErrors.courseId = VALIDATION_ERROR_MESSAGES.courseRequired;
      setEditFieldErrors(nextErrors);
      setScreenState("VALIDATION_ERROR");
      return;
    }

    const hasCourse = courses.some((course) => course.id === courseIdInput);
    if (!hasCourse) {
      nextErrors.courseId = VALIDATION_ERROR_MESSAGES.courseRequired;
      setEditFieldErrors(nextErrors);
      setScreenState("VALIDATION_ERROR");
      return;
    }

    if (!dueAtInput) {
      nextErrors.dueAt = VALIDATION_ERROR_MESSAGES.dueAtRequired;
      setEditFieldErrors(nextErrors);
      setScreenState("VALIDATION_ERROR");
      return;
    }

    setScreenState("SUBMITTING");
    setErrorText("");

    const result = await saveTaskEdit(taskId, {
      title: trimmedTitle,
      description: descriptionInput,
      attachments: attachmentsInput,
      courseId: courseIdInput,
      dueAt: dueAtInput,
      priority: priorityInput,
      status: statusInput,
    });

    if (!result.ok) {
      setScreenState("SUBMIT_FAILED");
      recordUnexpectedSubmitFailure("EDIT", result);
      setErrorText(mapSubmitFailedMessageBySource("EDIT", result.errorCode));
      return;
    }

    setScreenState("READY");
    setAllowLeave(true);
    router.navigate("/tabs/tasks");
  };

  const handleSaveCreate = async () => {
    const nextErrors: CreateFieldErrors = {
      title: "",
      courseId: "",
      dueAt: "",
    };
    setCreateFieldErrors(nextErrors);
    setErrorText("");

    const trimmedTitle = titleInput.trim();
    if (!trimmedTitle) {
      nextErrors.title = VALIDATION_ERROR_MESSAGES.titleRequired;
      setCreateFieldErrors(nextErrors);
      setScreenState("VALIDATION_ERROR");
      return;
    }

    if (!courseIdInput) {
      nextErrors.courseId = VALIDATION_ERROR_MESSAGES.courseRequired;
      setCreateFieldErrors(nextErrors);
      setScreenState("VALIDATION_ERROR");
      return;
    }

    const hasCourse = courses.some((course) => course.id === courseIdInput);
    if (!hasCourse) {
      nextErrors.courseId = VALIDATION_ERROR_MESSAGES.courseRequired;
      setCreateFieldErrors(nextErrors);
      setScreenState("VALIDATION_ERROR");
      return;
    }

    if (!dueAtInput) {
      nextErrors.dueAt = VALIDATION_ERROR_MESSAGES.dueAtRequired;
      setCreateFieldErrors(nextErrors);
      setScreenState("VALIDATION_ERROR");
      return;
    }

    setScreenState("SUBMITTING");
    setErrorText("");

    const result = await saveNewTask({
      title: trimmedTitle,
      description: descriptionInput,
      attachments: attachmentsInput,
      courseId: courseIdInput,
      dueAt: dueAtInput,
      priority: priorityInput,
      status: statusInput,
    });

    if (!result.ok) {
      setScreenState("SUBMIT_FAILED");
      recordUnexpectedSubmitFailure("CREATE", result);
      setErrorText(mapSubmitFailedMessageBySource("CREATE", result.errorCode));
      return;
    }

    setScreenState("READY");
    setAllowLeave(true);
    router.navigate("/tabs/tasks");
  };

  const executeDelete = async () => {
    if (!taskId || !editingTask) {
      setErrorText("任务不存在，正在返回任务页。");
      setAllowLeave(true);
      router.navigate("/tabs/tasks");
      return;
    }

    setScreenState("DELETING");
    setErrorText("");

    const result = await removeTask(taskId);
    if (!result.ok) {
      setScreenState("READY");
      recordUnexpectedSubmitFailure("DELETE", result);
      setErrorText(mapSubmitFailedMessageBySource("DELETE", result.errorCode));
      return;
    }

    setScreenState("READY");
    setAllowLeave(true);
    router.navigate("/tabs/tasks");
  };

  const handleDeletePress = () => {
    if (screenState === "SUBMITTING" || screenState === "DELETING") {
      return;
    }

    Alert.alert("确认删除任务", "删除后无法恢复，是否继续？", [
      { text: "取消", style: "cancel" },
      { text: "删除", style: "destructive", onPress: executeDelete },
    ]);
  };

  const modeLabel = taskId ? "编辑模式" : "新建模式";
  const pageTitle = taskId ? "编辑任务" : "新建任务";
  const saveLabel = taskId ? "保存修改" : "保存任务";
  const currentYear = now.getFullYear();
  const yearOptions = useMemo(
    () => Array.from({ length: 6 }, (_, index) => currentYear + index),
    [currentYear],
  );
  const monthOptions = useMemo(() => Array.from({ length: 12 }, (_, index) => index + 1), []);
  const dayOptions = useMemo(
    () =>
      Array.from(
        { length: getDaysInMonth(dueAtParts.year, dueAtParts.month) },
        (_, index) => index + 1,
      ),
    [dueAtParts.month, dueAtParts.year],
  );
  const hourOptions = useMemo(() => Array.from({ length: 24 }, (_, index) => index), []);
  const minuteOptions = useMemo(() => Array.from({ length: 60 }, (_, index) => index), []);
  const dueAtQuickOptions = useMemo<DueAtQuickOption[]>(() => {
    const formatQuickOptionLabel = (prefix: string, date: Date): string => {
      const month = (date.getMonth() + 1).toString().padStart(2, "0");
      const day = date.getDate().toString().padStart(2, "0");
      const hour = date.getHours().toString().padStart(2, "0");
      const minute = date.getMinutes().toString().padStart(2, "0");
      return `${prefix} ${month}/${day} ${hour}:${minute}`;
    };

    const ensureFuture = (candidate: Date, dayStep: number): Date => {
      const next = new Date(candidate);
      while (next.getTime() <= now.getTime()) {
        next.setDate(next.getDate() + dayStep);
      }
      return next;
    };

    const todayEvening = new Date(now);
    todayEvening.setHours(18, 0, 0, 0);
    const nextTodayEvening = ensureFuture(todayEvening, 1);

    const tomorrowMorning = new Date(now);
    tomorrowMorning.setDate(now.getDate() + 1);
    tomorrowMorning.setHours(9, 0, 0, 0);
    const nextTomorrowMorning = ensureFuture(tomorrowMorning, 1);

    const weekendNoon = new Date(now);
    const daysUntilSaturday = (6 - now.getDay() + 7) % 7;
    weekendNoon.setDate(now.getDate() + daysUntilSaturday);
    weekendNoon.setHours(12, 0, 0, 0);
    const nextWeekendNoon = ensureFuture(weekendNoon, 7);

    return [
      {
        label: formatQuickOptionLabel("今天", nextTodayEvening),
        value: nextTodayEvening.toISOString(),
      },
      {
        label: formatQuickOptionLabel("明天", nextTomorrowMorning),
        value: nextTomorrowMorning.toISOString(),
      },
      {
        label: formatQuickOptionLabel("本周末", nextWeekendNoon),
        value: nextWeekendNoon.toISOString(),
      },
    ];
  }, [now]);

  const selectedDueAtLabel = useMemo(() => {
    if (!dueAtInput) {
      return "未选择";
    }
    const selectedQuickOption = dueAtQuickOptions.find((option) => option.value === dueAtInput);
    if (selectedQuickOption) {
      return `${selectedQuickOption.label} (${new Date(selectedQuickOption.value).toLocaleString()})`;
    }
    const parsed = new Date(dueAtInput);
    if (Number.isNaN(parsed.getTime())) {
      return "未选择";
    }
    return parsed.toLocaleString();
  }, [dueAtInput, dueAtQuickOptions]);

  if (screenState === "LOADING") {
    return <LoadingView label="任务表单加载中..." />;
  }

  if (!taskId && hasNoCourse) {
    return (
      <View style={styles.blockedContainer}>
        <Text style={styles.pageTitle}>新建任务</Text>
        <InlineNotice message="创建任务前需要先创建课程。" type="warning" />
        <EmptyState
          title="暂无课程"
          description="任务必须归属课程，请先到课程页创建至少一门课程。"
          actionLabel="去课程页"
          onActionPress={() => router.navigate("/tabs/courses")}
        />
      </View>
    );
  }

  if (taskId && hasNoCourse) {
    return (
      <View style={styles.blockedContainer}>
        <Text style={styles.pageTitle}>编辑任务</Text>
        <InlineNotice message="当前没有可用课程，无法继续编辑任务。" type="warning" />
        <EmptyState
          title="暂无课程"
          description="请先创建课程，再回到任务页继续编辑该任务。"
          actionLabel="去课程页"
          onActionPress={() => router.navigate("/tabs/courses")}
        />
      </View>
    );
  }

  const commitDueAtParts = (nextParts: DueAtParts) => {
    const safeDay = Math.min(nextParts.day, getDaysInMonth(nextParts.year, nextParts.month));
    const normalizedParts: DueAtParts = { ...nextParts, day: safeDay };
    const nextDate = new Date(
      normalizedParts.year,
      normalizedParts.month - 1,
      normalizedParts.day,
      normalizedParts.hour,
      normalizedParts.minute,
      0,
      0,
    );
    setDueAtParts(normalizedParts);
    setDueAtInput(nextDate.toISOString());
    setCreateFieldErrors((prev) => ({ ...prev, dueAt: "" }));
    setEditFieldErrors((prev) => ({ ...prev, dueAt: "" }));
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>{pageTitle}</Text>
      <Text style={styles.modeText}>当前状态：{modeLabel}</Text>

      {errorText ? <InlineNotice message={errorText} type="error" onClose={() => setErrorText("")} /> : null}
      {screenState === "SUBMITTING" ? <InlineNotice message="正在保存任务数据..." type="info" /> : null}
      {screenState === "DELETING" ? <InlineNotice message="正在删除任务..." type="info" /> : null}

      <View style={styles.card}>
        <Text style={styles.label}>任务标题</Text>
        <TextInput
          value={titleInput}
          onChangeText={(value) => {
            setTitleInput(value);
            setCreateFieldErrors((prev) => ({ ...prev, title: "" }));
            setEditFieldErrors((prev) => ({ ...prev, title: "" }));
          }}
          editable={screenState !== "SUBMITTING" && screenState !== "DELETING"}
          style={styles.input}
          placeholder="请输入任务标题"
        />
        {!taskId && createFieldErrors.title ? (
          <Text style={styles.fieldErrorText}>{createFieldErrors.title}</Text>
        ) : null}
        {taskId && editFieldErrors.title ? (
          <Text style={styles.fieldErrorText}>{editFieldErrors.title}</Text>
        ) : null}

        <Text style={styles.label}>任务描述</Text>
        <TextInput
          value={descriptionInput}
          onChangeText={setDescriptionInput}
          editable={screenState !== "SUBMITTING" && screenState !== "DELETING"}
          style={[styles.input, styles.descriptionInput]}
          multiline
          placeholder="可选，补充任务说明"
        />

        <Text style={styles.label}>附件（图片/文件）</Text>
        <View style={styles.selectorGroup}>
          {Platform.OS === "web" ? (
            <View
              style={[
                styles.dropZone,
                isBusy || isUploadingAttachment ? styles.actionAreaDisabled : null,
              ]}
              onDragOver={(event: any) => {
                event.preventDefault();
              }}
              onDrop={(event: any) => {
                event.preventDefault();
                const dropped = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
                void handleFilesSelected(dropped as File[]);
              }}
            >
              <Text style={styles.dropZoneText}>拖拽文件到此处，或点击下面“选择文件”</Text>
              <input
                type="file"
                multiple
                onChange={(event) => {
                  void handleWebFileInput(event);
                }}
                disabled={isBusy || isUploadingAttachment}
              />
            </View>
          ) : (
            <View style={styles.nativeAttachmentActions}>
              <InlineNotice message="原生端支持从系统文件中选择附件。" type="info" />
              <Pressable
                style={[styles.selectorChip, isBusy || isUploadingAttachment ? styles.actionAreaDisabled : null]}
                onPress={() => {
                  void handleNativePickFiles();
                }}
                disabled={isBusy || isUploadingAttachment}
              >
                <Text style={styles.selectorChipText}>选择文件</Text>
              </Pressable>
            </View>
          )}

          {isUploadingAttachment ? <InlineNotice message="附件读取中..." type="info" /> : null}
          {attachmentsInput.length > 0 ? (
            <View style={styles.attachmentList}>
              {attachmentsInput.map((attachment) => (
                <View key={attachment.id} style={styles.attachmentItem}>
                  <View style={styles.attachmentMeta}>
                    <Text style={styles.attachmentName}>{attachment.name}</Text>
                    <Text style={styles.attachmentSize}>{formatAttachmentSize(attachment.size)}</Text>
                    {attachment.mimeType.startsWith("image/") ? (
                      <Pressable
                        onPress={() => setPreviewImageAttachment(attachment)}
                        disabled={isBusy || isUploadingAttachment}
                      >
                        <Image
                          source={{ uri: attachment.dataUrl }}
                          style={styles.attachmentPreviewImage}
                          resizeMode="cover"
                        />
                      </Pressable>
                    ) : null}
                  </View>
                  {!attachment.mimeType.startsWith("image/") ? (
                    <Pressable
                      onPress={() => {
                        void openAttachment(attachment);
                      }}
                      disabled={isBusy || isUploadingAttachment}
                    >
                      <Text style={styles.attachmentOpen}>打开</Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() => removeAttachment(attachment.id)}
                    disabled={isBusy || isUploadingAttachment}
                  >
                    <Text style={styles.attachmentRemove}>移除</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyAttachmentHint}>未添加附件</Text>
          )}
        </View>

        <Text style={styles.label}>所属课程</Text>
        <View style={styles.selectorGroup}>
          {courses.map((course) => {
            const selected = course.id === courseIdInput;
            return (
              <Pressable
                key={course.id}
                style={[
                  styles.selectorChip,
                  selected ? styles.selectorChipSelected : null,
                  screenState === "SUBMITTING" || screenState === "DELETING"
                    ? styles.actionAreaDisabled
                    : null,
                ]}
                onPress={() => {
                  setCourseIdInput(course.id);
                  setCreateFieldErrors((prev) => ({ ...prev, courseId: "" }));
                  setEditFieldErrors((prev) => ({ ...prev, courseId: "" }));
                }}
                disabled={screenState === "SUBMITTING" || screenState === "DELETING"}
              >
                <Text style={[styles.selectorChipText, selected ? styles.selectorChipTextSelected : null]}>
                  {course.name}
                </Text>
              </Pressable>
            );
          })}
          {!taskId && createFieldErrors.courseId ? (
            <Text style={styles.fieldErrorText}>{createFieldErrors.courseId}</Text>
          ) : null}
          {taskId && editFieldErrors.courseId ? (
            <Text style={styles.fieldErrorText}>{editFieldErrors.courseId}</Text>
          ) : null}
        </View>

        <Text style={styles.label}>截止时间</Text>
        <View style={styles.selectorGroup}>
          <Text style={styles.value}>当前选择：{selectedDueAtLabel}</Text>
          <View style={styles.optionWrap}>
            {dueAtQuickOptions.map((option) => {
              const selected = option.value === dueAtInput;
              return (
                <Pressable
                  key={option.value}
                  style={[
                    styles.selectorChip,
                    selected ? styles.selectorChipSelected : null,
                    isBusy ? styles.actionAreaDisabled : null,
                  ]}
                  onPress={() => {
                    setDueAtInput(option.value);
                    const parsed = new Date(option.value);
                    if (!Number.isNaN(parsed.getTime())) {
                      setDueAtParts(toDueAtParts(parsed));
                    }
                    setShowDueAtSelector(false);
                    setCreateFieldErrors((prev) => ({ ...prev, dueAt: "" }));
                    setEditFieldErrors((prev) => ({ ...prev, dueAt: "" }));
                  }}
                  disabled={isBusy}
                >
                  <Text style={[styles.selectorChipText, selected ? styles.selectorChipTextSelected : null]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            style={[
              styles.selectorChip,
              isBusy ? styles.actionAreaDisabled : null,
            ]}
            onPress={() => setShowDueAtSelector((prev) => !prev)}
            disabled={isBusy}
          >
            <Text style={styles.selectorChipText}>
              {showDueAtSelector ? "收起日期时间选择" : "选择日期时间"}
            </Text>
          </Pressable>
          {showDueAtSelector ? (
            <View style={styles.dateTimeSelectorPanel}>
              <Text style={styles.dateTimeSelectorTitle}>滑动滚轮选择日期时间</Text>
              <View style={styles.wheelRow}>
                <WheelColumn
                  label="年"
                  values={yearOptions}
                  selectedValue={dueAtParts.year}
                  onSelect={(year) => commitDueAtParts({ ...dueAtParts, year })}
                  disabled={isBusy}
                />
                <WheelColumn
                  label="月"
                  values={monthOptions}
                  selectedValue={dueAtParts.month}
                  onSelect={(month) => commitDueAtParts({ ...dueAtParts, month })}
                  disabled={isBusy}
                />
                <WheelColumn
                  label="日"
                  values={dayOptions}
                  selectedValue={dueAtParts.day}
                  onSelect={(day) => commitDueAtParts({ ...dueAtParts, day })}
                  disabled={isBusy}
                />
                <WheelColumn
                  label="时"
                  values={hourOptions}
                  selectedValue={dueAtParts.hour}
                  onSelect={(hour) => commitDueAtParts({ ...dueAtParts, hour })}
                  disabled={isBusy}
                />
                <WheelColumn
                  label="分"
                  values={minuteOptions}
                  selectedValue={dueAtParts.minute}
                  onSelect={(minute) => commitDueAtParts({ ...dueAtParts, minute })}
                  disabled={isBusy}
                />
              </View>
            </View>
          ) : null}
          {!taskId && createFieldErrors.dueAt ? (
            <Text style={styles.fieldErrorText}>{createFieldErrors.dueAt}</Text>
          ) : null}
          {taskId && editFieldErrors.dueAt ? (
            <Text style={styles.fieldErrorText}>{editFieldErrors.dueAt}</Text>
          ) : null}
        </View>

        <Text style={styles.label}>优先级</Text>
        <View style={styles.selectorGroup}>
          <View style={styles.optionWrap}>
            {TASK_PRIORITY_OPTIONS.map((option) => {
              const selected = option === priorityInput;
              return (
                <Pressable
                  key={option}
                  style={[
                    styles.selectorChip,
                    selected ? styles.selectorChipSelected : null,
                    isBusy ? styles.actionAreaDisabled : null,
                  ]}
                  onPress={() => setPriorityInput(option)}
                  disabled={isBusy}
                >
                  <Text style={[styles.selectorChipText, selected ? styles.selectorChipTextSelected : null]}>
                    {TASK_PRIORITY_LABELS[option] ?? option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Text style={styles.label}>状态</Text>
        <View style={styles.selectorGroup}>
          <View style={styles.optionWrap}>
            {TASK_STATUS_OPTIONS.map((option) => {
              const selected = option === statusInput;
              return (
                <Pressable
                  key={option}
                  style={[
                    styles.selectorChip,
                    selected ? styles.selectorChipSelected : null,
                    isBusy ? styles.actionAreaDisabled : null,
                  ]}
                  onPress={() => setStatusInput(option)}
                  disabled={isBusy}
                >
                  <Text style={[styles.selectorChipText, selected ? styles.selectorChipTextSelected : null]}>
                    {TASK_STATUS_LABELS[option] ?? option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {taskId ? (
        <View style={styles.editActions}>
          <Pressable
            style={[
              styles.actionArea,
              screenState === "SUBMITTING" || screenState === "DELETING" ? styles.actionAreaDisabled : null,
            ]}
            onPress={handleSaveEdit}
            disabled={screenState === "SUBMITTING" || screenState === "DELETING"}
          >
            <Text style={styles.actionText}>
              {screenState === "SUBMITTING" ? "保存中..." : saveLabel}
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.deleteActionArea,
              screenState === "SUBMITTING" || screenState === "DELETING" ? styles.actionAreaDisabled : null,
            ]}
            onPress={handleDeletePress}
            disabled={screenState === "SUBMITTING" || screenState === "DELETING"}
          >
            <Text style={styles.actionText}>
              {screenState === "DELETING" ? "删除中..." : "删除任务"}
            </Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          style={[styles.actionArea, screenState === "SUBMITTING" ? styles.actionAreaDisabled : null]}
          onPress={handleSaveCreate}
          disabled={screenState === "SUBMITTING"}
        >
          <Text style={styles.actionText}>
            {screenState === "SUBMITTING" ? "保存中..." : saveLabel}
          </Text>
        </Pressable>
      )}

      {previewImageAttachment ? (
        <View style={styles.imagePreviewMask}>
          <View style={styles.imagePreviewPanel}>
            <Text style={styles.imagePreviewTitle}>{previewImageAttachment.name}</Text>
            <Image
              source={{ uri: previewImageAttachment.dataUrl }}
              style={styles.imagePreviewLarge}
              resizeMode="contain"
            />
            <Pressable
              style={styles.imagePreviewCloseButton}
              onPress={() => setPreviewImageAttachment(null)}
            >
              <Text style={styles.imagePreviewCloseText}>关闭预览</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
    backgroundColor: "#F3F4F6",
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  modeText: {
    fontSize: 12,
    color: "#6B7280",
  },
  blockedContainer: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    padding: 16,
    gap: 12,
  },
  errorText: {
    fontSize: 13,
    color: "#B91C1C",
  },
  fieldErrorText: {
    fontSize: 12,
    color: "#B91C1C",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  label: {
    fontSize: 12,
    color: "#6B7280",
  },
  value: {
    fontSize: 14,
    color: "#111827",
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },
  descriptionInput: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  selectorGroup: {
    gap: 8,
  },
  nativeAttachmentActions: {
    gap: 8,
  },
  dropZone: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#9CA3AF",
    borderRadius: 10,
    padding: 12,
    backgroundColor: "#F9FAFB",
    gap: 8,
  },
  dropZoneText: {
    fontSize: 12,
    color: "#4B5563",
  },
  attachmentList: {
    gap: 8,
  },
  attachmentItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
  },
  attachmentMeta: {
    flex: 1,
    gap: 2,
  },
  attachmentName: {
    fontSize: 13,
    color: "#111827",
  },
  attachmentSize: {
    fontSize: 11,
    color: "#6B7280",
  },
  attachmentRemove: {
    fontSize: 12,
    color: "#B91C1C",
    fontWeight: "600",
  },
  attachmentOpen: {
    fontSize: 12,
    color: "#1D4ED8",
    fontWeight: "600",
    marginRight: 12,
  },
  emptyAttachmentHint: {
    fontSize: 12,
    color: "#6B7280",
  },
  attachmentPreviewImage: {
    width: 88,
    height: 88,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginTop: 6,
  },
  imagePreviewMask: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(17, 24, 39, 0.8)",
    justifyContent: "center",
    padding: 16,
  },
  imagePreviewPanel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  imagePreviewTitle: {
    fontSize: 13,
    color: "#111827",
    fontWeight: "600",
  },
  imagePreviewLarge: {
    width: "100%",
    height: 320,
    backgroundColor: "#F3F4F6",
    borderRadius: 8,
  },
  imagePreviewCloseButton: {
    backgroundColor: "#111827",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  imagePreviewCloseText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  dateTimeSelectorPanel: {
    gap: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 8,
    backgroundColor: "#F9FAFB",
  },
  dateTimeSelectorTitle: {
    fontSize: 12,
    color: "#374151",
    fontWeight: "600",
  },
  wheelRow: {
    flexDirection: "row",
    gap: 8,
  },
  wheelColumn: {
    flex: 1,
    minWidth: 56,
    gap: 6,
  },
  wheelLabel: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
  },
  wheelViewport: {
    height: WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ROWS,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  wheelContent: {
    paddingVertical: WHEEL_PADDING_HEIGHT,
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  wheelItemText: {
    fontSize: 14,
    color: "#6B7280",
  },
  wheelItemTextSelected: {
    color: "#111827",
    fontWeight: "700",
  },
  wheelSelectionIndicator: {
    position: "absolute",
    left: 4,
    right: 4,
    top: WHEEL_PADDING_HEIGHT,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#9CA3AF",
    backgroundColor: "rgba(229, 231, 235, 0.45)",
  },
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  selectorChip: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
  },
  selectorChipSelected: {
    borderColor: "#111827",
    backgroundColor: "#E5E7EB",
  },
  selectorChipText: {
    fontSize: 14,
    color: "#111827",
  },
  selectorChipTextSelected: {
    fontWeight: "600",
  },
  actionArea: {
    backgroundColor: "#111827",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  editActions: {
    gap: 10,
  },
  deleteActionArea: {
    backgroundColor: "#B91C1C",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  actionAreaDisabled: {
    opacity: 0.7,
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
