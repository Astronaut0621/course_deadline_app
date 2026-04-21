import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { COURSE_COLORS } from "../../constants/course-colors";

type CourseColorPickerProps = {
  selectedColor: string;
  onSelect: (color: string) => void;
};

export function CourseColorPicker({ selectedColor, onSelect }: CourseColorPickerProps) {
  return (
    <View style={styles.wrap}>
      {COURSE_COLORS.map((color) => (
        <Pressable
          key={color}
          onPress={() => onSelect(color)}
          style={[styles.dot, { backgroundColor: color }, selectedColor === color && styles.selected]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  selected: {
    borderWidth: 2,
    borderColor: "#111827",
  },
});
