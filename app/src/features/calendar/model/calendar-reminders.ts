import { namespacedAsyncStorage } from "@/shared/storage/namespacedStorage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export type CalendarReminderMode = "off" | "evening" | "morning";
type ReminderRecord = { mode: CalendarReminderMode; notificationId?: string };
const STORAGE_KEY = "calendar-outfit-reminders-v1";

async function readRecords(): Promise<Record<string, ReminderRecord>> {
  try {
    return JSON.parse((await namespacedAsyncStorage.getItem(STORAGE_KEY)) || "{}");
  } catch {
    return {};
  }
}

export async function getCalendarReminderMode(entryId: string): Promise<CalendarReminderMode> {
  return (await readRecords())[entryId]?.mode ?? "off";
}

export async function removeCalendarReminder(entryId: string): Promise<void> {
  const records = await readRecords();
  if (records[entryId]?.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(records[entryId].notificationId!).catch(() => {});
  }
  delete records[entryId];
  await namespacedAsyncStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export async function saveCalendarReminder(
  entryId: string,
  mode: CalendarReminderMode,
  dateKey: string,
  title: string,
  wearTimeIso: string,
): Promise<"scheduled" | "off" | "permission_denied" | "past"> {
  if (Platform.OS === "web") return "off";
  await removeCalendarReminder(entryId);
  if (mode === "off") return "off";

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("outfit-reminders", {
      name: "Outfit reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  const status = existing.granted ? existing : await Notifications.requestPermissionsAsync();
  if (!status.granted) return "permission_denied";

  const [year, month, day] = dateKey.split("-").map(Number);
  const triggerDate = new Date(year, month - 1, day, 19, 0);
  if (mode === "evening") triggerDate.setDate(triggerDate.getDate() - 1);
  if (mode === "morning") {
    triggerDate.setHours(7, 0, 0, 0);
    const wearTime = new Date(wearTimeIso);
    if (!Number.isNaN(wearTime.getTime()) && wearTime < triggerDate) {
      triggerDate.setTime(wearTime.getTime() - 60 * 60 * 1000);
    }
  }
  if (triggerDate.getTime() <= Date.now()) return "past";

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: mode === "evening" ? "Tomorrow's outfit" : "Today's outfit",
      body: `${title} is planned in LookAI.`,
      data: { entryId, dateKey, route: "/(root)/calendar" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      ...(Platform.OS === "android" ? { channelId: "outfit-reminders" } : {}),
    },
  });
  const records = await readRecords();
  records[entryId] = { mode, notificationId };
  await namespacedAsyncStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  return "scheduled";
}
