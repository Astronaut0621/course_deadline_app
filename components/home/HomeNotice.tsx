import React from "react";
import { StyleSheet, View } from "react-native";
import { InlineNotice } from "../common/InlineNotice";

type HomeNoticeType = "info" | "success" | "warning";

type HomeNoticeProps = {
  message: string;
  type?: HomeNoticeType;
};

export function HomeNotice({ message, type = "info" }: HomeNoticeProps) {
  if (!message) {
    return null;
  }

  return (
    <View style={styles.container}>
      <InlineNotice message={message} type={type} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: -4,
  },
});
