import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export type InlineNoticeType = "info" | "success" | "warning" | "error";

type InlineNoticeProps = {
  message: string;
  type?: InlineNoticeType;
  closeLabel?: string;
  onClose?: () => void;
};

export function InlineNotice({ message, type = "info", closeLabel = "关闭", onClose }: InlineNoticeProps) {
  if (!message) {
    return null;
  }

  const isSuccess = type === "success";
  const isWarning = type === "warning";
  const isError = type === "error";

  return (
    <View
      style={[
        styles.container,
        isSuccess ? styles.success : null,
        isWarning ? styles.warning : null,
        isError ? styles.error : null,
      ]}
    >
      <Text
        style={[
          styles.text,
          isSuccess ? styles.successText : null,
          isWarning ? styles.warningText : null,
          isError ? styles.errorText : null,
        ]}
      >
        {message}
      </Text>
      {onClose ? (
        <Pressable onPress={onClose} hitSlop={8}>
          <Text
            style={[
              styles.closeText,
              isSuccess ? styles.successText : null,
              isWarning ? styles.warningText : null,
              isError ? styles.errorText : null,
            ]}
          >
            {closeLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  success: {
    borderColor: "#A7F3D0",
    backgroundColor: "#ECFDF5",
  },
  warning: {
    borderColor: "#FDE68A",
    backgroundColor: "#FFFBEB",
  },
  error: {
    borderColor: "#FECACA",
    backgroundColor: "#FEF2F2",
  },
  text: {
    flex: 1,
    fontSize: 12,
    color: "#1E3A8A",
  },
  successText: {
    color: "#166534",
  },
  warningText: {
    color: "#92400E",
  },
  errorText: {
    color: "#B91C1C",
  },
  closeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1E3A8A",
  },
});
