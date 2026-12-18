import { IconCalendarEvent, IconChevronRight } from "@tabler/icons-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export interface UpcomingEvent {
  id: string;
  date: string;
  time: string | null;
  title: string;
  location: string | null;
}

export interface UpcomingEventsData {
  events: UpcomingEvent[];
  error?: string;
}

export function UpcomingEventsCard({
  data,
  onPlanOutfit,
}: {
  data: UpcomingEventsData;
  onPlanOutfit?: (event: UpcomingEvent) => void;
}) {
  const events = Array.isArray(data.events) ? data.events : [];
  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Upcoming plans</Text>
      {events.length === 0 ? (
        <View style={styles.empty}>
          <IconCalendarEvent size={21} color="#8B98A5" />
          <Text style={styles.muted}>
            {data.error || "No upcoming LookAI plans found."}
          </Text>
        </View>
      ) : (
        events.map((event) => (
          <Pressable
            key={event.id}
            accessibilityRole="button"
            accessibilityLabel={`Plan an outfit for ${event.title}`}
            onPress={() => onPlanOutfit?.(event)}
            style={styles.event}
          >
            <View style={styles.dateBox}>
              <Text style={styles.day}>{event.date.slice(8, 10)}</Text>
              <Text style={styles.month}>
                {new Date(`${event.date}T12:00:00`).toLocaleString(undefined, { month: "short" })}
              </Text>
            </View>
            <View style={styles.details}>
              <Text numberOfLines={1} style={styles.title}>{event.title}</Text>
              <Text numberOfLines={1} style={styles.muted}>
                {[event.time, event.location].filter(Boolean).join(" · ") || event.date}
              </Text>
            </View>
            <IconChevronRight size={18} color="#8B98A5" />
          </Pressable>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginBottom: 12, gap: 9 },
  heading: { color: "#E7E9EA", fontSize: 16, fontWeight: "700" },
  event: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 11,
    borderWidth: 1,
    borderColor: "#2F3336",
    borderRadius: 14,
    backgroundColor: "#16181C",
  },
  dateBox: {
    width: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: "#202327",
  },
  day: { color: "#E7E9EA", fontSize: 18, fontWeight: "700" },
  month: { color: "#8B98A5", fontSize: 11 },
  details: { flex: 1, gap: 4 },
  title: { color: "#E7E9EA", fontSize: 13, fontWeight: "600" },
  muted: { color: "#8B98A5", fontSize: 12, flex: 1 },
  empty: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2F3336",
    borderRadius: 14,
    backgroundColor: "#16181C",
    padding: 14,
  },
});
