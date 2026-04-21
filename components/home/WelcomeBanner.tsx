import React from "react";
import { StyleSheet, Text, View } from "react-native";

type WelcomeBannerProps = {
  username: string;
  formattedDate: string;
  message: string;
};

export function WelcomeBanner({ username, formattedDate, message }: WelcomeBannerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.dateText}>{formattedDate}</Text>
      <Text style={styles.titleText}>你好，{username}</Text>
      <Text style={styles.messageText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  dateText: {
    fontSize: 13,
    color: "#6B7280",
  },
  titleText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  messageText: {
    fontSize: 14,
    color: "#374151",
  },
});
