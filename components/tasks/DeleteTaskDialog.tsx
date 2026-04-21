import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

type DeleteTaskDialogProps = {
  visible: boolean;
  taskTitle?: string;
  confirming?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteTaskDialog({ visible, taskTitle, confirming = false, onCancel, onConfirm }: DeleteTaskDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.mask}>
        <View style={styles.panel}>
          <Text style={styles.title}>确认删除任务</Text>
          <Text style={styles.desc}>删除 {taskTitle ?? "该任务"} 后无法恢复，是否继续？</Text>
          <View style={styles.actions}>
            <Pressable style={[styles.cancelBtn, confirming ? styles.disabledBtn : null]} onPress={onCancel} disabled={confirming}>
              <Text style={styles.cancelText}>取消</Text>
            </Pressable>
            <Pressable
              style={[styles.deleteBtn, confirming ? styles.disabledBtn : null]}
              onPress={onConfirm}
              disabled={confirming}
            >
              <Text style={styles.deleteText}>{confirming ? "删除中..." : "确认删除"}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    backgroundColor: "rgba(17,24,39,0.45)",
    justifyContent: "center",
    padding: 16,
  },
  panel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },
  desc: {
    fontSize: 13,
    color: "#374151",
    lineHeight: 20,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#E5E7EB",
  },
  cancelText: {
    color: "#111827",
    fontWeight: "600",
  },
  deleteBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#B91C1C",
  },
  deleteText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  disabledBtn: {
    opacity: 0.65,
  },
});
