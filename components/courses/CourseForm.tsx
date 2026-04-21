import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { CourseColorPicker } from "./CourseColorPicker";

type CourseFormProps = {
  visible: boolean;
  mode: "create" | "edit";
  initialName?: string;
  initialColor?: string;
  error?: string | null;
  onClose: () => void;
  onSubmit: (payload: { name: string; color: string }) => void;
};

export function CourseForm({
  visible,
  mode,
  initialName = "",
  initialColor = "#4F46E5",
  error,
  onClose,
  onSubmit,
}: CourseFormProps) {
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setColor(initialColor);
    }
  }, [visible, initialName, initialColor]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.mask}>
        <View style={styles.panel}>
          <Text style={styles.title}>{mode === "create" ? "新增课程" : "编辑课程"}</Text>
          <TextInput
            placeholder="输入课程名称"
            value={name}
            onChangeText={setName}
            style={styles.input}
            maxLength={40}
          />
          <Text style={styles.label}>选择课程颜色</Text>
          <CourseColorPicker selectedColor={color} onSelect={setColor} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>取消</Text>
            </Pressable>
            <Pressable style={styles.submitBtn} onPress={() => onSubmit({ name, color })}>
              <Text style={styles.submitText}>{mode === "create" ? "创建" : "保存"}</Text>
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
  title: { fontSize: 18, fontWeight: "700", color: "#111827" },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  label: { fontSize: 13, color: "#374151", fontWeight: "600" },
  error: { color: "#B91C1C", fontSize: 12 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 4 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: "#E5E7EB" },
  cancelText: { color: "#111827", fontWeight: "600" },
  submitBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: "#111827" },
  submitText: { color: "#FFF", fontWeight: "600" },
});
