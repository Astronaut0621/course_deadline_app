const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function formatDate(input: Date): string {
  return input.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export function getRemainingText(dueAt: string, nowMs = Date.now()): string {
  const dueMs = new Date(dueAt).getTime();
  if (!Number.isFinite(dueMs)) {
    return "";
  }

  const daysDiff = Math.ceil((dueMs - nowMs) / DAY_IN_MS);

  if (daysDiff < 0) {
    return `已逾期 ${Math.abs(daysDiff)} 天`;
  }
  if (daysDiff === 0) {
    return "今天截止";
  }
  if (daysDiff === 1) {
    return "明天截止";
  }
  return `${daysDiff} 天后截止`;
}

export function formatDueAt(dueAt: string): string {
  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
