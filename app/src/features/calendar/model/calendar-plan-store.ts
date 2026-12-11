import { create } from "zustand";
import { FAKE_CALENDAR_PLAN } from "@/shared/data/fake-data";

export interface CalendarPlan {
  images: string[];
  caption: string;
  time: Date;
  occasion: string;
  createdAt: Date;
}

interface CalendarPlanState {
  plannedOutfit: CalendarPlan | null;
  setPlannedOutfit: (plan: CalendarPlan | null) => void;
}

export const useCalendarPlanStore = create<CalendarPlanState>((set) => ({
  plannedOutfit: FAKE_CALENDAR_PLAN,
  setPlannedOutfit: (plan) => set({ plannedOutfit: plan }),
}));
