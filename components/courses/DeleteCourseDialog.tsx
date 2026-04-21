import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

type DeleteCourseDialogProps = {
  visible: boolean;
  courseName?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteCourseDialog({ visible, courseName, onCancel, onConfirm }: DeleteCourseDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.mask}>
        <View style={styles.panel}>
          <Text style={styles.title}>确认删除课程</Text>
          <Text style={styles.desc}>删除 {courseName ?? "该课程"} 后，关联任务会一并删除。</Text>
          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelText}>取消</Text>
            </Pressable>
            <Pressable style={styles.deleteBtn} onPress={onConfirm}>
              <Text style={styles.deleteText}>确认删除</Text>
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
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  title: { fontSize: 17, fontWeight: "700", color: "#111827" },
  desc: { fontSize: 13, color: "#374151", lineHeight: 20 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 4 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: "#E5E7EB" },
  cancelText: { color: "#111827", fontWeight: "600" },
  deleteBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: "#B91C1C" },
  deleteText: { color: "#FFF", fontWeight: "600" },
});
