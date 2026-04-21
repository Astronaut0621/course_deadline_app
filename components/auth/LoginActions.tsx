import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

type LoginActionsProps = {
  submitting: boolean;
  onLoginPress: () => void;
  onGuestPress: () => void;
};

export function LoginActions({ submitting, onLoginPress, onGuestPress }: LoginActionsProps) {
  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.primaryButton, submitting ? styles.buttonDisabled : null]}
        disabled={submitting}
        onPress={onLoginPress}
      >
        {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>登录</Text>}
      </Pressable>

      <Pressable
        style={[styles.secondaryButton, submitting ? styles.buttonDisabled : null]}
        disabled={submitting}
        onPress={onGuestPress}
      >
        <Text style={styles.secondaryText}>{submitting ? "处理中..." : "进入体验"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  primaryButton: {
    height: 50,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
  },
  primaryText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  secondaryButton: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#9CA3AF",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1F2937",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
