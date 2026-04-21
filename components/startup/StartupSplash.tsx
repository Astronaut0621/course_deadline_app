import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import type { StartupPhase } from "../../hooks/useAuthBootstrap";

type StartupSplashProps = {
  phase: StartupPhase;
  errorMessage: string | null;
};

function getPhaseLabel(phase: StartupPhase): string {
  if (phase === "INITIALIZING") {
    return "正在初始化应用...";
  }
  if (phase === "READING_STORAGE") {
    return "正在读取本地会话...";
  }
  if (phase === "VALIDATING_SESSION") {
    return "正在校验登录状态...";
  }
  if (phase === "NAVIGATING_HOME" || phase === "NAVIGATING_LOGIN") {
    return "即将进入应用...";
  }
  return "正在恢复启动状态...";
}

export function StartupSplash({ phase, errorMessage }: StartupSplashProps) {
  return (
    <View style={styles.screen}>
      <View style={styles.topSpacer} />

      <View style={styles.centerContent}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoText}>CD</Text>
        </View>
        <Text style={styles.appName}>Course Deadline</Text>
      </View>

      <View style={styles.bottomContent}>
        <ActivityIndicator size="small" color="#2563EB" />
        <Text style={styles.phaseText}>{errorMessage ?? getPhaseLabel(phase)}</Text>
        <Text style={styles.versionText}>v0.1.0</Text>
      </View>

      <View style={styles.bottomSpacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  topSpacer: {
    flex: 1,
  },
  centerContent: {
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 24,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  appName: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  bottomContent: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 24,
  },
  phaseText: {
    fontSize: 13,
    color: "#4B5563",
    textAlign: "center",
  },
  versionText: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  bottomSpacer: {
    flex: 1,
  },
});
