import React from "react";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="tabs" options={{ gestureEnabled: false }} />
      <Stack.Screen name="task-form" options={{ presentation: "card" }} />
    </Stack>
  );
}
