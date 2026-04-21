import React from "react";
import { FlatList } from "react-native";
import { CourseCard, CourseCardData } from "./CourseCard";

type CourseListProps = {
  courses: CourseCardData[];
  onPress: (courseId: string) => void;
  onEdit: (courseId: string) => void;
  onDelete: (courseId: string) => void;
};

export function CourseList({ courses, onPress, onEdit, onDelete }: CourseListProps) {
  return (
    <FlatList
      data={courses}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ gap: 10, paddingBottom: 80 }}
      renderItem={({ item }) => (
        <CourseCard course={item} onPress={onPress} onEdit={onEdit} onDelete={onDelete} />
      )}
    />
  );
}
