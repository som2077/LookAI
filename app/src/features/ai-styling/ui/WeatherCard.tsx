import {
  IconCloud,
  IconCloudRain,
  IconCloudStorm,
  IconSnowflake,
  IconSun,
  IconWind,
} from "@tabler/icons-react-native";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

export type WeatherData = {
  date: string; // e.g. "Wed Jul 22"
  tempC: number; // temperature in Celsius
  condition: string; // e.g. "Sunny", "Rainy", "Cloudy"
  rainPct: number; // e.g. 65
  windKmh: number; // e.g. 8
  stormPct: number; // e.g. 25
};

type WeatherIconComponent = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

const CONDITION_ICON: Record<
  string,
  { Icon: WeatherIconComponent; color: string }
> = {
  Sunny: { Icon: IconSun, color: "#F59E0B" },
  "Partly Cloudy": { Icon: IconCloud, color: "#E7E9EA" },
  Cloudy: { Icon: IconCloud, color: "#9CA3AF" },
  Rainy: { Icon: IconCloudRain, color: "#60A5FA" },
  Stormy: { Icon: IconCloudStorm, color: "#A78BFA" },
  Snowy: { Icon: IconSnowflake, color: "#93C5FD" },
  Windy: { Icon: IconWind, color: "#5ECFC2" },
  default: { Icon: IconSun, color: "#F59E0B" },
};

interface WeatherCardProps {
  weather: WeatherData;
}

export default function WeatherCard({ weather }: WeatherCardProps) {
  const { Icon: WeatherIcon, color: iconColor } =
    CONDITION_ICON[weather.condition] ?? CONDITION_ICON.default;

  return (
    <View style={styles.card}>
      <View style={styles.mainRow}>
        <View style={styles.iconWrap}>
          <View style={styles.iconBox}>
            <WeatherIcon size={28} color={iconColor} strokeWidth={1.8} />
          </View>
          <Text style={styles.conditionLabel}>Weather</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.statCol}>
          <Text style={styles.statValue}>{weather.rainPct}%</Text>
          <Text style={styles.statLabel}>Rain</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.statCol}>
          <Text style={styles.statValue}>{weather.windKmh} km/h</Text>
          <Text style={styles.statLabel}>Wind</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.statCol}>
          <Text style={styles.statValue}>{weather.stormPct}%</Text>
          <Text style={styles.statLabel}>Storm</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {weather.date} · {weather.tempC}°C · {weather.condition}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(22, 24, 28, 0.80)",
    borderRadius: 16,
    padding: 14,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  mainRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconWrap: {
    alignItems: "center",
    flex: 1,
  },
  iconBox: {
    marginBottom: 4,
  },
  conditionLabel: {
    fontSize: 12,
    color: "#8B98A5",
    fontWeight: "600",
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: "#2F3336",
    marginHorizontal: 4,
  },
  statCol: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#E7E9EA",
  },
  statLabel: {
    fontSize: 12,
    color: "#71767B",
    marginTop: 2,
  },
  footer: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#2F3336",
    paddingTop: 8,
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: "#8B98A5",
    fontWeight: "500",
  },
});
