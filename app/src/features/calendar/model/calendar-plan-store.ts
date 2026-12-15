import { buildFakeCalendarEntries } from "@/shared/data/fake-data";
import { toLocalDateString } from "@/shared/utils/date";
import type { SupabaseClient } from "@supabase/supabase-js";
import { create } from "zustand";

export interface CalendarPlan {
  images: string[];
  caption: string;
  time: Date;
  occasion: string;
  createdAt: Date;
}

export interface CalendarOutfitEntry {
  id: string;
  dateKey: string;
  title: string;
  wornTime: string;
  images: string[];
  itemIds: string[];
  itemCount: number;
  score: number | null;
  description: string;
  occasion: string;
  weather?: { condition: string; temp: string };
  imageUri: string;
  isPlanned: boolean;
}

export interface UpsertCalendarEntryInput {
  title: string;
  description: string;
  wornTimeIso: string;
  images: string[];
  itemIds?: string[];
  occasion: string;
  isPlanned: boolean;
  weather?: { condition: string; temp: string };
}

const normalizeDateKey = (rawDate: string | null | undefined): string => {
  if (!rawDate) return toLocalDateString(new Date());
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) return rawDate;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return toLocalDateString(new Date());
  return toLocalDateString(parsed);
};

const toCalendarPlan = (entry: CalendarOutfitEntry): CalendarPlan => ({
  images:
    entry.images.length > 0
      ? entry.images
      : entry.imageUri
        ? [entry.imageUri]
        : [],
  caption: entry.title || entry.description || "Planned Outfit",
  time: entry.wornTime ? new Date(entry.wornTime) : new Date(),
  occasion: entry.occasion || "Casual",
  createdAt: new Date(),
});

const findUpcomingPlannedOutfit = (
  entriesByDate: Record<string, CalendarOutfitEntry[]>,
): CalendarPlan | null => {
  const todayKey = toLocalDateString(new Date());
  const upcomingKeys = Object.keys(entriesByDate)
    .filter((key) => key >= todayKey)
    .sort();

  for (const key of upcomingKeys) {
    const planned = entriesByDate[key]?.find((e) => e.isPlanned);
    if (planned) return toCalendarPlan(planned);
  }
  return null;
};

interface CalendarPlanState {
  selectedDateKey: string;
  plannedOutfit: CalendarPlan | null;
  entriesByDate: Record<string, CalendarOutfitEntry[]>;
  isLoadingMonth: boolean;
  isSavingEntry: boolean;
  calendarError: string | null;
  hasSeededFakeEntries: boolean;
  setSelectedDateKey: (dateKey: string) => void;
  setPlannedOutfit: (plan: CalendarPlan | null) => void;
  seedFakeCalendarIfEmpty: () => void;
  loadMonthEntries: (
    supabase: SupabaseClient,
    userId: string | null | undefined,
    year: number,
    month: number,
  ) => Promise<void>;
  upsertPlannedEntry: (
    supabase: SupabaseClient,
    userId: string | null | undefined,
    dateKey: string,
    input: UpsertCalendarEntryInput,
    existingId?: string,
  ) => Promise<CalendarOutfitEntry | null>;
  deleteEntry: (
    supabase: SupabaseClient,
    userId: string | null | undefined,
    dateKey: string,
    entryId: string,
  ) => Promise<void>;
  markAsWorn: (
    supabase: SupabaseClient,
    userId: string | null | undefined,
    dateKey: string,
    entryId: string,
  ) => Promise<CalendarOutfitEntry | null>;
}

export const useCalendarPlanStore = create<CalendarPlanState>((set, get) => ({
  selectedDateKey: toLocalDateString(new Date()),
  plannedOutfit: null,
  entriesByDate: {},
  isLoadingMonth: false,
  isSavingEntry: false,
  calendarError: null,
  hasSeededFakeEntries: false,

  setSelectedDateKey: (dateKey) => set({ selectedDateKey: dateKey }),

  setPlannedOutfit: (plan) => set({ plannedOutfit: plan }),

  seedFakeCalendarIfEmpty: () => {
    const state = get();
    if (
      state.hasSeededFakeEntries ||
      Object.keys(state.entriesByDate).length > 0
    ) {
      return;
    }
    const seeded = buildFakeCalendarEntries();
    set({
      entriesByDate: seeded,
      plannedOutfit: findUpcomingPlannedOutfit(seeded),
      hasSeededFakeEntries: true,
    });
  },

  loadMonthEntries: async (supabase, userId, year, month) => {
    if (!supabase || !userId) {
      get().seedFakeCalendarIfEmpty();
      set({ isLoadingMonth: false });
      return;
    }

    set({ isLoadingMonth: true, calendarError: null });
    try {
      const startKey = toLocalDateString(new Date(year, month, 1));
      const endKey = toLocalDateString(new Date(year, month + 1, 0));
      const startPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;

      const { data, error } = await supabase
        .from("logged_outfits")
        .select(
          "id, date, title, worn_time, item_count, item_ids, score, description, weather_condition, weather_temp, image_url, is_planned, occasion",
        )
        .eq("user_id", userId)
        .gte("date", startKey)
        .lte("date", `${endKey}T23:59:59.999Z`)
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      const nextMonthMap: Record<string, CalendarOutfitEntry[]> = {};
      for (const row of data ?? []) {
        const key = normalizeDateKey(row.date);
        if (!nextMonthMap[key]) nextMonthMap[key] = [];
        const img = row.image_url ?? "";
        const itemIds = Array.isArray((row as any).item_ids)
          ? ((row as any).item_ids as unknown[]).filter(
              (id): id is string => typeof id === "string" && id.length > 0,
            )
          : [];
        nextMonthMap[key].push({
          id: row.id,
          dateKey: key,
          title: row.title || "Outfit",
          wornTime: row.worn_time || new Date().toISOString(),
          images: img ? [img] : [],
          itemIds,
          itemCount: Math.max(
            row.item_count ?? 0,
            itemIds.length,
            img ? 1 : 0,
          ),
          score: row.score ?? null,
          description: row.description ?? "",
          occasion: row.occasion || "Casual",
          weather: row.weather_condition
            ? {
                condition: row.weather_condition,
                temp: String(row.weather_temp ?? ""),
              }
            : undefined,
          imageUri: img,
          isPlanned: Boolean(row.is_planned),
        });
      }

      // Preserve entries from other months while replacing the loaded month cleanly
      const prev = get().entriesByDate;
      if (
        (data ?? []).length === 0 &&
        Object.keys(prev).length === 0 &&
        !get().hasSeededFakeEntries
      ) {
        const seeded = buildFakeCalendarEntries();
        set({
          entriesByDate: seeded,
          plannedOutfit: findUpcomingPlannedOutfit(seeded),
          hasSeededFakeEntries: true,
          isLoadingMonth: false,
        });
        return;
      }

      const merged: Record<string, CalendarOutfitEntry[]> = {};
      for (const [k, list] of Object.entries(prev)) {
        if (!k.startsWith(startPrefix)) {
          merged[k] = list;
        } else if ((data ?? []).length === 0) {
          // Keep any local/fake entries in this month when DB has no rows
          merged[k] = list;
        }
      }
      for (const [k, list] of Object.entries(nextMonthMap)) {
        merged[k] = list;
      }

      set({
        entriesByDate: merged,
        plannedOutfit: findUpcomingPlannedOutfit(merged),
        isLoadingMonth: false,
      });
    } catch (err: any) {
      if (
        Object.keys(get().entriesByDate).length === 0 &&
        !get().hasSeededFakeEntries
      ) {
        const seeded = buildFakeCalendarEntries();
        set({
          entriesByDate: seeded,
          plannedOutfit: findUpcomingPlannedOutfit(seeded),
          hasSeededFakeEntries: true,
          isLoadingMonth: false,
          calendarError: err?.message || "Failed to load calendar outfits",
        });
        return;
      }
      set({
        isLoadingMonth: false,
        calendarError: err?.message || "Failed to load calendar outfits",
      });
    }
  },

  upsertPlannedEntry: async (supabase, userId, dateKey, input, existingId) => {
    set({ isSavingEntry: true, calendarError: null });

    const itemIds = (input.itemIds ?? []).filter(
      (id): id is string => typeof id === "string" && id.length > 0,
    );

    const payload = {
      date: dateKey,
      title: input.title.trim() || "Planned Outfit",
      worn_time: input.wornTimeIso,
      item_count: Math.max(input.images.length, itemIds.length),
      item_ids: itemIds.length > 0 ? itemIds : null,
      description: input.description.trim() || null,
      occasion: input.occasion || "Casual",
      weather_condition: input.weather?.condition ?? null,
      weather_temp: input.weather?.temp ?? null,
      image_url: input.images[0] || null,
      is_planned: input.isPlanned,
    };

    try {
      let savedId = existingId || `local-${Date.now()}`;

      if (supabase && userId) {
        if (existingId && !existingId.startsWith("local-")) {
          const { data, error } = await supabase
            .from("logged_outfits")
            .update(payload)
            .eq("id", existingId)
            .eq("user_id", userId)
            .select("id")
            .single();
          if (error) throw error;
          if (data?.id) savedId = data.id;
        } else {
          const { data, error } = await supabase
            .from("logged_outfits")
            .insert({
              user_id: userId,
              ...payload,
            })
            .select("id")
            .single();
          if (error) throw error;
          if (data?.id) savedId = data.id;
        }
      }

      const savedEntry: CalendarOutfitEntry = {
        id: savedId,
        dateKey,
        title: payload.title,
        wornTime: payload.worn_time,
        images: input.images,
        itemIds,
        itemCount: payload.item_count,
        score: null,
        description: payload.description ?? "",
        occasion: payload.occasion,
        weather: input.weather,
        imageUri: payload.image_url ?? "",
        isPlanned: payload.is_planned,
      };

      const prevEntries = get().entriesByDate;
      const dayList = prevEntries[dateKey] ?? [];
      const updatedDayList = existingId
        ? dayList.map((item) => (item.id === existingId ? savedEntry : item))
        : [savedEntry, ...dayList];

      const nextEntries = {
        ...prevEntries,
        [dateKey]: updatedDayList,
      };

      set({
        entriesByDate: nextEntries,
        plannedOutfit: findUpcomingPlannedOutfit(nextEntries),
        isSavingEntry: false,
      });

      return savedEntry;
    } catch (err: any) {
      set({
        isSavingEntry: false,
        calendarError: err?.message || "Could not save outfit plan",
      });
      throw err;
    }
  },

  deleteEntry: async (supabase, userId, dateKey, entryId) => {
    set({ calendarError: null });
    try {
      if (supabase && userId && !entryId.startsWith("local-")) {
        const { error } = await supabase
          .from("logged_outfits")
          .delete()
          .eq("id", entryId)
          .eq("user_id", userId);
        if (error) throw error;
      }

      const prevEntries = get().entriesByDate;
      const filtered = (prevEntries[dateKey] ?? []).filter(
        (item) => item.id !== entryId,
      );
      const nextEntries = { ...prevEntries };
      if (filtered.length === 0) {
        delete nextEntries[dateKey];
      } else {
        nextEntries[dateKey] = filtered;
      }

      set({
        entriesByDate: nextEntries,
        plannedOutfit: findUpcomingPlannedOutfit(nextEntries),
      });
    } catch (err: any) {
      set({
        calendarError: err?.message || "Could not remove outfit",
      });
      throw err;
    }
  },

  markAsWorn: async (supabase, userId, dateKey, entryId) => {
    set({ calendarError: null });
    const prevEntries = get().entriesByDate;
    const target = (prevEntries[dateKey] ?? []).find(
      (item) => item.id === entryId,
    );
    if (!target) return null;

    try {
      if (supabase && userId && !entryId.startsWith("local-")) {
        const { error } = await supabase
          .from("logged_outfits")
          .update({ is_planned: false })
          .eq("id", entryId)
          .eq("user_id", userId);
        if (error) throw error;
      }

      const updatedEntry: CalendarOutfitEntry = {
        ...target,
        isPlanned: false,
      };
      const nextEntries = {
        ...prevEntries,
        [dateKey]: (prevEntries[dateKey] ?? []).map((item) =>
          item.id === entryId ? updatedEntry : item,
        ),
      };

      set({
        entriesByDate: nextEntries,
        plannedOutfit: findUpcomingPlannedOutfit(nextEntries),
      });

      return updatedEntry;
    } catch (err: any) {
      set({
        calendarError: err?.message || "Could not mark outfit as worn",
      });
      throw err;
    }
  },
}));
