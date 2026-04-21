import React from "react";
import { StyleSheet, View } from "react-native";
import { StatCard } from "./StatCard";

type StatsItem = {
  label: string;
  value: string;
};

type StatsGridProps = {
  stats: StatsItem[];
};

export function StatsGrid({ stats }: StatsGridProps) {
  const [firstRow, secondRow] = [stats.slice(0, 2), stats.slice(2, 4)];

  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        {firstRow.map((item) => (
          <StatCard key={item.label} label={item.label} value={item.value} />
        ))}
      </View>

      <View style={styles.row}>
        {secondRow.map((item) => (
          <StatCard key={item.label} label={item.label} value={item.value} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 10,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
});
