import React from "react";
import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
      backBehavior="history"
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "首页",
          tabBarLabel: "首页",
        }}
      />
      <Tabs.Screen
        name="courses"
        options={{
          title: "课程",
          tabBarLabel: "课程",
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: "任务",
          tabBarLabel: "任务",
        }}
      />
    </Tabs>
  );
}
