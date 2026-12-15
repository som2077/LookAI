import { toLocalDateString } from "@/shared/utils/date";
import { useCalendarPlanStore } from "../calendar-plan-store";

describe("useCalendarPlanStore", () => {
  beforeEach(() => {
    useCalendarPlanStore.setState({
      selectedDateKey: toLocalDateString(new Date()),
      plannedOutfit: null,
      entriesByDate: {},
      isLoadingMonth: false,
      isSavingEntry: false,
      calendarError: null,
      hasSeededFakeEntries: false,
    });
  });

  it("initializes with zero fake placeholder plans", () => {
    const state = useCalendarPlanStore.getState();
    expect(state.plannedOutfit).toBeNull();
    expect(state.entriesByDate).toEqual({});
  });

  it("loads real logged_outfits rows into normalized date keys and computes upcoming plannedOutfit", async () => {
    const today = new Date();
    const todayKey = toLocalDateString(today);
    const mockRows = [
      {
        id: "row-1",
        date: todayKey,
        title: "Evening Dinner",
        worn_time: today.toISOString(),
        item_count: 2,
        score: null,
        description: "Black blazer fit",
        occasion: "Date",
        weather_condition: null,
        weather_temp: null,
        image_url: "https://example.com/look.jpg",
        is_planned: true,
      },
    ];

    const mockSupabase: any = {
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                order: jest.fn().mockReturnValue({
                  limit: jest.fn().mockResolvedValue({
                    data: mockRows,
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      }),
    };

    await useCalendarPlanStore
      .getState()
      .loadMonthEntries(
        mockSupabase,
        "user-1",
        today.getFullYear(),
        today.getMonth(),
      );

    const state = useCalendarPlanStore.getState();
    expect(state.entriesByDate[todayKey]).toHaveLength(1);
    expect(state.entriesByDate[todayKey][0].title).toBe("Evening Dinner");
    expect(state.plannedOutfit?.caption).toBe("Evening Dinner");
  });

  it("inserts, updates, and deletes planned outfits cleanly", async () => {
    const todayKey = toLocalDateString(new Date());

    const singleMock = jest
      .fn()
      .mockResolvedValueOnce({ data: { id: "db-plan-1" }, error: null })
      .mockResolvedValueOnce({ data: { id: "db-plan-1" }, error: null });

    const mockSupabase: any = {
      from: jest.fn().mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({ single: singleMock }),
        }),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              select: jest.fn().mockReturnValue({ single: singleMock }),
            }),
          }),
        }),
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ error: null }),
          }),
        }),
      }),
    };

    const created = await useCalendarPlanStore
      .getState()
      .upsertPlannedEntry(mockSupabase, "user-1", todayKey, {
        title: "Studio Look",
        description: "Minimal monochrome",
        wornTimeIso: new Date().toISOString(),
        images: ["https://example.com/a.jpg"],
        occasion: "Work",
        isPlanned: true,
      });

    expect(created?.id).toBe("db-plan-1");
    expect(useCalendarPlanStore.getState().entriesByDate[todayKey]).toHaveLength(1);

    await useCalendarPlanStore
      .getState()
      .upsertPlannedEntry(
        mockSupabase,
        "user-1",
        todayKey,
        {
          title: "Updated Studio Look",
          description: "Minimal monochrome",
          wornTimeIso: new Date().toISOString(),
          images: ["https://example.com/a.jpg"],
          occasion: "Work",
          isPlanned: true,
        },
        "db-plan-1",
      );

    expect(useCalendarPlanStore.getState().entriesByDate[todayKey][0].title).toBe(
      "Updated Studio Look",
    );

    await useCalendarPlanStore
      .getState()
      .deleteEntry(mockSupabase, "user-1", todayKey, "db-plan-1");

    expect(
      useCalendarPlanStore.getState().entriesByDate[todayKey],
    ).toBeUndefined();
    expect(useCalendarPlanStore.getState().plannedOutfit).toBeNull();
  });

  it("persists linked itemIds and converts planned look to worn via markAsWorn", async () => {
    const todayKey = toLocalDateString(new Date());
    const singleMock = jest.fn().mockResolvedValue({
      data: { id: "db-slot-1" },
      error: null,
    });
    const eqUpdateSecond = jest.fn().mockResolvedValue({ error: null });
    const eqUpdateFirst = jest.fn().mockReturnValue({ eq: eqUpdateSecond });

    const mockSupabase: any = {
      from: jest.fn().mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({ single: singleMock }),
        }),
        update: jest.fn().mockReturnValue({
          eq: eqUpdateFirst,
        }),
      }),
    };

    const created = await useCalendarPlanStore
      .getState()
      .upsertPlannedEntry(mockSupabase, "user-1", todayKey, {
        title: "Casual Look (2)",
        description: "",
        wornTimeIso: new Date().toISOString(),
        images: ["https://example.com/top.jpg", "https://example.com/shoe.jpg"],
        itemIds: ["item-top-1", "item-shoe-1"],
        occasion: "Casual",
        isPlanned: true,
      });

    expect(created?.itemIds).toEqual(["item-top-1", "item-shoe-1"]);
    expect(useCalendarPlanStore.getState().plannedOutfit).not.toBeNull();

    const worn = await useCalendarPlanStore
      .getState()
      .markAsWorn(mockSupabase, "user-1", todayKey, "db-slot-1");

    expect(worn?.isPlanned).toBe(false);
    expect(worn?.itemIds).toEqual(["item-top-1", "item-shoe-1"]);
    expect(useCalendarPlanStore.getState().entriesByDate[todayKey][0].isPlanned).toBe(false);
    expect(useCalendarPlanStore.getState().plannedOutfit).toBeNull();
  });

  it("seeds rich fake calendar entries when DB returns no rows", async () => {
    const today = new Date();
    const todayKey = toLocalDateString(today);
    const mockSupabase: any = {
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            gte: jest.fn().mockReturnValue({
              lte: jest.fn().mockReturnValue({
                order: jest.fn().mockReturnValue({
                  limit: jest.fn().mockResolvedValue({
                    data: [],
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      }),
    };

    await useCalendarPlanStore
      .getState()
      .loadMonthEntries(
        mockSupabase,
        "user-1",
        today.getFullYear(),
        today.getMonth(),
      );

    const state = useCalendarPlanStore.getState();
    expect(state.hasSeededFakeEntries).toBe(true);
    expect(Object.keys(state.entriesByDate).length).toBeGreaterThanOrEqual(8);
    expect(state.entriesByDate[todayKey]?.length).toBeGreaterThanOrEqual(2);
    expect(state.plannedOutfit).not.toBeNull();
  });
});
