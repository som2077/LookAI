import { cloudinaryUrl } from "@/shared/cloudinary/transform";
import {
  IconLeaf,
  IconSnowflake,
  IconSun,
  IconUmbrella,
} from "@tabler/icons-react-native";
import { FlashList } from "@shopify/flash-list";
import { Image as ExpoImage } from "expo-image";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Dimensions, Pressable, Text, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import {
  LastOutfit,
  useOutfitAnalysisStore,
} from "@/features/ai-styling/model/outfit-analysis-store";
import { useScanHistoryStore } from "@/features/scanning/model/scan-history-store";
import { useAnalysisCompleteNotification } from "@/shared/notifications/notification-service";
import { useRouter } from "expo-router";

const SVG_SIZE = 72;
const STROKE_WIDTH = 4.5;
const RADIUS = (SVG_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = SVG_SIZE / 2;

const CARD_H_MARGIN = 20;
const CARD_WIDTH = Dimensions.get("window").width - CARD_H_MARGIN * 2;

const SCAN_MODE_ROUTES: Record<"label" | "fit-check", { pathname: string }> = {
  label: { pathname: "/(root)/add-clothes/label-result" },
  "fit-check": { pathname: "/(root)/add-clothes/fitcheck-result" },
};

const getSeasonIcon = (
  label: string,
  color: string = "#FFFFFF",
  size: number = 12,
) => {
  const norm = label.toLowerCase().trim();
  if (norm.includes("summer") || norm.includes("sunny") || norm.includes("hot")) {
    return <IconSun size={size} color={color} strokeWidth={2} />;
  }
  if (norm.includes("winter") || norm.includes("cold") || norm.includes("snow")) {
    return <IconSnowflake size={size} color={color} strokeWidth={2} />;
  }
  if (
    norm.includes("spring") ||
    norm.includes("autumn") ||
    norm.includes("fall") ||
    norm.includes("season") ||
    norm.includes("leaf")
  ) {
    return <IconLeaf size={size} color={color} strokeWidth={2} />;
  }
  if (norm.includes("monsoon") || norm.includes("rain")) {
    return <IconUmbrella size={size} color={color} strokeWidth={2} />;
  }
  return <IconLeaf size={size} color={color} strokeWidth={2} />;
};

// ─── Slide type: either a completed outfit or the in-progress analysis ───────

interface AnalyzingSlide {
  type: "analyzing";
  imageUri: string;
  progress: number;
}

interface CompletedSlide {
  type: "completed";
  outfit: LastOutfit;
  outfitIndex: number;
}

type CardSlide = AnalyzingSlide | CompletedSlide;

// ─── Sub-component: single completed outfit slide ────────────────────────────

const CompletedCardSlide = React.memo(function CompletedCardSlide({
  outfit,
  outfitIndex,
  onViewDetails,
}: {
  outfit: LastOutfit;
  outfitIndex: number;
  onViewDetails: (i: number) => void;
}) {
  const displaySubtitle = useMemo(() => {
    if (outfit.clothingData) {
      const cat = outfit.clothingData.category;
      const subCat = outfit.clothingData.subCategory;
      if (cat && subCat && cat.toLowerCase() !== subCat.toLowerCase()) {
        return `${cat} · ${subCat}`;
      }
      if (cat || subCat) {
        return cat || subCat;
      }
    }
    return outfit.subtitle;
  }, [outfit.clothingData, outfit.subtitle]);

  const displayTags: string[] = useMemo(() => {
    if (
      outfit.clothingData?.season &&
      Array.isArray(outfit.clothingData.season) &&
      outfit.clothingData.season.length > 0
    ) {
      return outfit.clothingData.season.slice(0, 2);
    }
    return (outfit.tags || []).slice(0, 2);
  }, [outfit.clothingData, outfit.tags]);

  return (
    <Pressable
      style={{ width: CARD_WIDTH }}
      onPress={() => onViewDetails(outfitIndex)}
    >
      <View className="flex-row rounded-[24px] border border-white/15 bg-[#16181C]/85 overflow-hidden h-40">
        <View
          className="justify-center items-center rounded-[24px]"
          style={{
            width: 135,
            height: 140,
            backgroundColor: "#1D1F23",
          }}
        >
          <ExpoImage
            source={{ uri: cloudinaryUrl(outfit.imageUri, "thumbnail") }}
            style={{ width: "100%", height: "100%" }}
            contentFit="contain"
            cachePolicy="memory"
          />
        </View>

        <View className="flex-1 justify-between">
          <View className="px-2 pt-3 pb-1 ml-1">
            <View className="flex-row items-start justify-between mb-1">
              <Text
                className="text-[#E7E9EA] font-bold flex-1 mr-2"
                style={{ fontSize: 17, fontFamily: "TikTokSans16pt-Bold" }}
                numberOfLines={1}
              >
                {outfit.name}
              </Text>
              <Text
                style={{
                  color: "#8B98A5",
                  fontSize: 11,
                  marginTop: 2,
                  marginRight: 7,
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                  borderRadius: 30,
                  paddingVertical: 3,
                  paddingHorizontal: 8,
                  fontFamily: "TikTokSans16pt-Medium",
                }}
              >
                {outfit.time}
              </Text>
            </View>
            <Text
              style={{
                color: "#71767B",
                fontSize: 12,
                marginBottom: 8,
                marginTop: 2,
                fontFamily: "TikTokSans16pt-Regular",
              }}
            >
              {displaySubtitle}
            </Text>
            <View className="flex-row flex-wrap gap-[6px]">
              {displayTags.map((tag: string) => (
                <View
                  key={tag}
                  className="rounded-[6px] px-3 py-[4px]"
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    borderWidth: 1,
                    borderColor: "rgba(255, 255, 255, 0.14)",
                    backgroundColor: "rgba(255, 255, 255, 0.08)",
                    borderRadius: 8,
                  }}
                >
                  {getSeasonIcon(tag, "#E7E9EA", 12)}
                  <Text
                    style={{
                      color: "#E7E9EA",
                      fontSize: 11,
                      fontFamily: "TikTokSans16pt-Medium",
                    }}
                  >
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* View Details hint — the outer card handles the tap */}
          <View
            style={{
              flexDirection: "row",
              gap: 6,
              marginHorizontal: 10,
              marginBottom: 10,
              marginTop: -4,
            }}
          >
            <View
              style={{
                flex: 1,
                paddingVertical: 10,
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  color: "#EFF3F4",
                  fontSize: 13,
                  fontFamily: "TikTokSans16pt-Bold",
                }}
              >
                Analysis complete and ready to view.
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

// ─── Sub-component: single analyzing slide ───

const AnalyzingCardSlide = React.memo(function AnalyzingCardSlide({
  imageUri,
  progress,
}: {
  imageUri: string;
  progress: number;
}) {
  const strokeDashoffset = CIRCUMFERENCE * (1 - Math.min(progress, 100) / 100);

  return (
    <View style={{ width: CARD_WIDTH }}>
      <View className="flex-row rounded-[24px] border border-white/15 bg-[#16181C]/85 overflow-hidden h-40">
        <View
          style={{ width: 135, height: 140 }}
          className="overflow-hidden justify-center items-center rounded-[24px]"
        >
          <ExpoImage
            source={{ uri: cloudinaryUrl(imageUri, "card") }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
            blurRadius={5}
            cachePolicy="memory"
          />
          <View
            className="absolute inset-0 items-center justify-center "
            style={{ backgroundColor: "rgba(0,0,0,0.38)" }}
          >
            <Svg width={SVG_SIZE} height={SVG_SIZE}>
              <Circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={STROKE_WIDTH}
                fill="none"
              />
              <G rotation="-90" origin={`${CENTER}, ${CENTER}`}>
                <Circle
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS}
                  stroke="#ffffff"
                  strokeWidth={STROKE_WIDTH}
                  fill="none"
                  strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </G>
            </Svg>
            <Text
              className="absolute text-white font-bold"
              style={{ fontSize: 13 }}
            >
              {`${Math.round(progress)}%`}
            </Text>
          </View>
        </View>

        <View className="flex-1 justify-center px-3 ml-1">
          <Text
            className="text-[#E7E9EA] font-bold mb-2"
            style={{ fontSize: 16 }}
          >
            Analyzing cloth...
          </Text>
          <View className="h-[9px] rounded-full bg-white/10 w-4/5 mb-[7px]" />
          <View className="h-[9px] rounded-full bg-white/10 w-3/5 mb-[7px]" />
          <View className="h-[9px] rounded-full bg-white/10 w-2/5 mb-[10px]" />
          <Text className="text-[#71767B] font-sans" style={{ fontSize: 11 }}>
            {"We'll notify you when done!"}
          </Text>
        </View>
      </View>
    </View>
  );
});

const ModeGroupCarousel = React.memo(function ModeGroupCarousel({
  slides,
  handleViewDetails,
}: {
  slides: CardSlide[];
  handleViewDetails: (index: number) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<any>(null);

  // The analyzing slide (if present) is always first in its group.
  const hasAnalyzing = slides[0]?.type === "analyzing";

  // Auto-scroll to the analyzing slide once it appears.
  useEffect(() => {
    if (hasAnalyzing && slides.length > 1) {
      const timer = setTimeout(() => {
        listRef.current?.scrollToIndex({ index: 0, animated: true });
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [hasAnalyzing, slides.length]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: { index: number | null }[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const viewabilityConfig = useRef({
    viewAreaCoveragePercentThreshold: 50,
  }).current;

  const keyExtractor = useCallback((item: CardSlide, i: number) => {
    if (item.type === "analyzing") return `analyzing-${item.imageUri}`;
    return `completed-${item.outfitIndex}`;
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: CardSlide }) => {
      if (item.type === "analyzing") {
        return (
          <AnalyzingCardSlide
            imageUri={item.imageUri}
            progress={item.progress}
          />
        );
      }
      return (
        <CompletedCardSlide
          outfit={item.outfit}
          outfitIndex={item.outfitIndex}
          onViewDetails={handleViewDetails}
        />
      );
    },
    [handleViewDetails],
  );

  const safeIndex = Math.min(activeIndex, slides.length - 1);

  return (
    <View className="mb-2">
      <FlashList
        ref={listRef}
        data={slides}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10 }}
        snapToInterval={CARD_WIDTH + 10}
        snapToAlignment="start"
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        style={{ flexGrow: 0, marginHorizontal: CARD_H_MARGIN }}
      />

      {slides.length > 1 && (
        <View className="flex-row justify-center items-center mt-2 gap-[5px]">
          {slides.map((_, i) => (
            <View
              key={i}
              style={{
                width: i === safeIndex ? 8 : 6,
                height: i === safeIndex ? 8 : 6,
                borderRadius: 5,
                backgroundColor: i === safeIndex ? "#EFF3F4" : "#2F3336",
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
});

export const OutfitAnalyzingCard = React.memo(function OutfitAnalyzingCard() {
  const router = useRouter();
  const isAnalyzing = useOutfitAnalysisStore((state) => state.isAnalyzing);
  const isDone = useOutfitAnalysisStore((state) => state.isDone);
  const imageUri = useOutfitAnalysisStore((state) => state.imageUri);
  const progress = useOutfitAnalysisStore((state) => state.progress);
  const currentMode = useOutfitAnalysisStore((state) => state.currentMode);
  const lastOutfits = useOutfitAnalysisStore((state) => state.lastOutfits);
  const cleanupDaily = useOutfitAnalysisStore((state) => state.cleanupDaily);

  const prevIsDoneRef = useRef(false);
  const notifyComplete = useAnalysisCompleteNotification();

  // Check for 3 AM cleanup on mount
  useEffect(() => {
    cleanupDaily();
  }, [cleanupDaily]);

  // Play chime when analysis finishes
  useEffect(() => {
    if (isDone && !prevIsDoneRef.current) {
      notifyComplete();
    }
    prevIsDoneRef.current = isDone;
  }, [isDone, notifyComplete]);

  const handleViewDetails = useCallback(
    (index: number) => {
      const outfit = lastOutfits[index];
      if (outfit && outfit.mode === "scan-cloth") {
        const aiData = outfit.clothingData;
        router.push({
          pathname: "/(root)/add-clothes/form",
          params: {
            mode: "scanned",
            photoUri: outfit.imageUri,
            name: outfit.name,
            category: aiData?.category,
            subCategory: aiData?.subCategory || aiData?.subcategory,
            color: aiData?.primaryColor,
            occasion: aiData?.occasion?.[0] || "Casual",
            season: aiData?.season?.[0] || "All",
            brand: aiData?.brand || "",
            careInstructions: aiData?.careInstructions || "",
            notes: aiData?.notes || "",
            outfitIndex: index.toString(),
          },
        } as never);
      } else if (
        outfit &&
        (outfit.mode === "label" || outfit.mode === "fit-check")
      ) {
        const route = SCAN_MODE_ROUTES[outfit.mode];
        const scanId = useScanHistoryStore.getState().addScan({
          type: outfit.mode,
          thumbnail: outfit.imageUri,
          date: new Date().toISOString(),
          result: outfit.clothingData as Record<string, unknown>,
          isFavorite: false,
        });
        router.push({
          pathname: route.pathname,
          params: { scanId, outfitIndex: index.toString() },
        } as never);
      } else {
        router.push(`/(root)/outfit-log-detail?index=${index}` as never);
      }
    },
    [router, lastOutfits],
  );

  // Completed outfits grouped by mode — stable unless the list changes, so the
  // memoized carousels are not rebuilt on every progress tick.
  const completedGroups = useMemo(() => {
    const groups: Record<string, CardSlide[]> = {};

    // Add completed outfits to their respective mode groups
    lastOutfits.forEach((outfit, i) => {
      const mode = outfit.mode || "scan-cloth";
      if (!groups[mode]) groups[mode] = [];
      groups[mode].unshift({
        type: "completed" as const,
        outfit,
        outfitIndex: i,
      });
    });

    return groups;
  }, [lastOutfits]);

  const analyzingSlide: AnalyzingSlide | null =
    isAnalyzing && imageUri
      ? { type: "analyzing", imageUri, progress }
      : null;
  const analyzingMode = analyzingSlide ? currentMode || "scan-cloth" : null;

  const groupModes = useMemo(() => {
    const modes = Object.keys(completedGroups);
    if (analyzingMode && !modes.includes(analyzingMode)) {
      modes.push(analyzingMode);
    }
    return modes;
  }, [completedGroups, analyzingMode]);

  if (groupModes.length === 0) return null;

  return (
    <View className="mt-3 mb-1">
      {groupModes.map((mode) => {
        const completed = completedGroups[mode] ?? [];
        const slides =
          analyzingSlide && analyzingMode === mode
            ? [analyzingSlide, ...completed]
            : completed;
        return (
          <ModeGroupCarousel
            key={mode}
            slides={slides}
            handleViewDetails={handleViewDetails}
          />
        );
      })}
    </View>
  );
});
