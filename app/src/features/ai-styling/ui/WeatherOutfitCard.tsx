import { useWeatherStore } from "@/features/weather/model/weather-store";
import {
  IconAlertCircle,
  IconCloud,
  IconCloudRain,
  IconCloudSnow,
  IconCloudStorm,
  IconDroplet,
  IconMapPin,
  IconMoon,
  IconRefresh,
  IconSun,
  // IconTemperature,
  IconUvIndex,
  IconWind,
} from "@tabler/icons-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  Pressable,
  Animated as RNAnimated,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

// ─── Comfort Ring ─────────────────────────────────────────────────────────────

const RING_SIZE = 70;
const STROKE = 6;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ComfortRing({ score }: { score: number }) {
  const progress = useRef(new RNAnimated.Value(0)).current;

  useEffect(() => {
    RNAnimated.timing(progress, {
      toValue: score / 100,
      duration: 1200,
      easing: Easing.out(Easing.cubic) as any,
      useNativeDriver: false,
    }).start();
  }, [score]);

  const center = RING_SIZE / 2;

  return (
    <View style={styles.ringContainer}>
      <AnimatedArc
        progress={progress}
        center={center}
        circumference={CIRCUMFERENCE}
        radius={RADIUS}
        stroke={STROKE}
      />
      <View style={styles.ringTextBox}>
        <Text style={styles.ringScore}>{score}</Text>
        <Text style={styles.ringLabel}>Comfort</Text>
      </View>
    </View>
  );
}

function AnimatedArc({
  progress,
  center,
  circumference,
  radius,
  stroke,
}: {
  progress: RNAnimated.Value;
  center: number;
  circumference: number;
  radius: number;
  stroke: number;
}) {
  const [dashOffset, setDashOffset] = useState(circumference);

  useEffect(() => {
    const id = progress.addListener(({ value }) => {
      setDashOffset(circumference * (1 - value));
    });
    return () => progress.removeListener(id);
  }, []);

  return (
    <Svg width={RING_SIZE} height={RING_SIZE} style={StyleSheet.absoluteFill}>
      <Circle
        cx={center}
        cy={center}
        r={radius}
        stroke="#2F3336"
        strokeWidth={stroke}
        fill="transparent"
      />
      <Circle
        cx={center}
        cy={center}
        r={radius}
        stroke="#1D9BF0"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={dashOffset}
        fill="transparent"
        transform={`rotate(-90 ${center} ${center})`}
      />
    </Svg>
  );
}

// ─── Weather Icon ─────────────────────────────────────────────────────────────

function WeatherIcon({
  iconCode,
  spinStyle,
}: {
  iconCode: string;
  spinStyle: any;
}) {
  const isNight = iconCode.endsWith("n");
  const code = iconCode.slice(0, 2);

  if (code === "01") {
    return isNight ? (
      <IconMoon size={54} color="#7C8FAB" strokeWidth={1.5} />
    ) : (
      <Animated.View style={spinStyle}>
        <IconSun size={54} color="#F5A623" strokeWidth={1.5} />
      </Animated.View>
    );
  }
  if (code === "02" || code === "03" || code === "04") {
    return <IconCloud size={54} color="#94A3B8" strokeWidth={1.5} />;
  }
  if (code === "09" || code === "10") {
    return <IconCloudRain size={54} color="#60A5FA" strokeWidth={1.5} />;
  }
  if (code === "11") {
    return <IconCloudStorm size={54} color="#818CF8" strokeWidth={1.5} />;
  }
  if (code === "13") {
    return <IconCloudSnow size={54} color="#BAE6FD" strokeWidth={1.5} />;
  }
  return (
    <Animated.View style={spinStyle}>
      <IconSun size={54} color="#F5A623" strokeWidth={1.5} />
    </Animated.View>
  );
}

// ─── Stat Chip ────────────────────────────────────────────────────────────────

function StatChip({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <View style={styles.statChip}>
      {icon}
      <View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const WeatherOutfitCard = React.memo(function WeatherOutfitCard() {
  const { data, loading, error, fetchWeather } = useWeatherStore();

  const spin = useSharedValue(0);
  const blink = useSharedValue(1);

  useEffect(() => {
    spin.value = withRepeat(
      withTiming(360, { duration: 12000, easing: Easing.linear }),
      -1,
      false,
    );
    blink.value = withRepeat(
      withSequence(
        withTiming(0.2, { duration: 800 }),
        withTiming(1, { duration: 800 }),
      ),
      -1,
      true,
    );
  }, []);

  const spinStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotate: `${spin.value}deg` }],
    };
  });

  const blinkStyle = useAnimatedStyle(() => {
    return {
      opacity: blink.value,
    };
  });

  useEffect(() => {
    fetchWeather();
  }, []);

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading && !data) {
    return (
      <View style={styles.outerWrapper}>
        <View style={[styles.card, styles.skeleton]} />
      </View>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if ((error || !data) && !loading) {
    const isDenied = error === "location_denied";
    return (
      <View style={styles.outerWrapper}>
        <View style={styles.errorCard}>
          <IconAlertCircle size={20} color="#9CA3AF" strokeWidth={1.8} />
          <Text style={styles.errorText}>
            {isDenied
              ? "Location access denied. Enable it in Settings."
              : "Could not load weather. Please retry."}
          </Text>
          <Pressable onPress={fetchWeather} style={styles.retryBtn}>
            <IconRefresh size={13} color="#A78BFA" strokeWidth={2} />
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!data) return null;

  return (
    <View style={styles.outerWrapper}>
      <View style={styles.card}>
        {/* ── Top row: icon + info ── */}
        <View style={styles.topRow}>
          {/* Weather icon */}
          <View style={styles.iconBox}>
            <WeatherIcon iconCode={data.weatherIcon} spinStyle={spinStyle} />
            <Text style={styles.conditionText} numberOfLines={1}>
              {data.condition}
            </Text>
          </View>

          {/* Right side */}
          <View style={styles.infoBox}>
            {/* Location + live */}
            <View style={styles.locationPill}>
              <IconMapPin size={11} color="#E7E9EA" strokeWidth={2} />
              <Text style={styles.locationText} numberOfLines={1}>
                {data.city}, {data.state}
              </Text>
              {data.isLive && (
                <>
                  <Animated.View style={[styles.liveDot, blinkStyle]} />
                  <Text style={styles.liveText}>Live</Text>
                </>
              )}
            </View>

            {/* Temperature */}
            <Text style={styles.tempText}>{data.temperatureCelsius}°C</Text>

            {/* Feels like */}
            <Text style={styles.feelsLike}>Feels like {data.feelsLike}°C</Text>
          </View>

          {/* Comfort ring */}
          <ComfortRing score={data.comfortScore} />
        </View>

        {/* ── Divider ── */}
        <View style={styles.divider} />

        {/* ── Stats row: humidity · wind · uv ── */}
        <View style={styles.statsRow}>
          <StatChip
            icon={<IconDroplet size={16} color="#2A78FF" strokeWidth={2} />}
            value={`${data.humidityPercent}%`}
            label="Humidity"
          />
          <View style={styles.statDivider} />
          <StatChip
            icon={<IconWind size={16} color="#7C6AFA" strokeWidth={2} />}
            value={`${data.windKmh} km/h`}
            label="Wind"
          />
          <View style={styles.statDivider} />
          <StatChip
            icon={<IconUvIndex size={16} color="#F59E0B" strokeWidth={2} />}
            value={`${data.uvIndex} UV`}
            label={data.uvLevel}
          />
        </View>
      </View>
    </View>
  );
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  outerWrapper: { marginTop: 10 },

  card: {
    backgroundColor: "rgba(22, 24, 28, 0.78)",
    borderColor: "rgba(255, 255, 255, 0.13)",
    borderWidth: 1,
    borderRadius: 40,
    padding: 25,
    shadowColor: "#000000",
    shadowOpacity: 0.45,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },

  skeleton: {
    minHeight: 150,
    backgroundColor: "#16181C",
    borderColor: "#2F3336",
  },

  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(22, 24, 28, 0.78)",
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
  },
  errorText: { flex: 1, fontSize: 12, color: "#8B98A5", lineHeight: 17 },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(124, 106, 255, 0.18)",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  retryText: { fontSize: 11, color: "#C4B5FD", fontWeight: "700" },

  // Top row
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 23,
    marginBottom: 14,
  },

  iconBox: {
    alignItems: "center",
    gap: 9,
  },
  conditionText: {
    fontSize: 10,
    color: "#8B98A5",
    fontWeight: "600",
    textAlign: "center",
  },

  infoBox: {
    flex: 1,
  },

  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 4,
  },
  locationText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#E7E9EA",
    flexShrink: 1,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#F4212E",
    marginLeft: 2,
  },
  liveText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#E7E9EA",
  },

  tempText: {
    fontSize: 36,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -1,
    lineHeight: 40,
  },
  feelsLike: {
    fontSize: 11,
    color: "#71767B",
    fontWeight: "500",
    marginTop: 2,
  },

  // Comfort ring
  ringContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  ringTextBox: { alignItems: "center", justifyContent: "center" },
  ringScore: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
    lineHeight: 20,
  },
  ringLabel: {
    fontSize: 7,
    fontWeight: "600",
    color: "#71767B",
    letterSpacing: 0.3,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: "#2F3336",
    marginBottom: 14,
  },

  // Stats row
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    justifyContent: "center",
  },
  statValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#E7E9EA",
  },
  statLabel: {
    fontSize: 10,
    color: "#71767B",
    fontWeight: "500",
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#2F3336",
  },
});
