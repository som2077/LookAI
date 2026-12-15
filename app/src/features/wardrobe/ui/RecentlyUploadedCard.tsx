import { useHasOutfitActivity } from "@/features/ai-styling/model/useHasOutfitActivity";
import { IconBell, IconX } from "@tabler/icons-react-native";
import { Image as ExpoImage, type ImageSource } from "expo-image";
import React from "react";
import { Animated, Pressable, Text, View } from "react-native";

const AVATAR_SOURCES: ImageSource[] = [
  require("@/assets/images/mirror_selfie_guy.jpg"),
  require("@/assets/images/mirror_selfie_girl.jpg"),
  require("@/assets/images/selfi3rd.jpg"),
];

const AvatarCircle = ({
  source,
  marginLeft = 0,
}: {
  source: ImageSource;
  marginLeft?: number;
}) => (
  <View
    style={{
      width: 60,
      height: 60,
      borderRadius: 60,
      borderWidth: 5,
      borderColor: "#101010",
      overflow: "hidden",
      backgroundColor: "#202327",
      marginLeft,
    }}
  >
    <ExpoImage
      source={source}
      style={{ width: "100%", height: "100%" }}
      contentFit="cover"
      cachePolicy="memory-disk"
    />
  </View>
);

export const RecentlyUploadedHeading = React.memo(
  function RecentlyUploadedHeading() {
    return (
      <Text
        style={{
          fontFamily: "TikTokSans16pt-Bold",
        }}
        className="text-[#E7E9EA] text-[20px] mx-[20px] mt-4"
      >
        Recently Styled
      </Text>
    );
  },
);

export const NotifyBanner = React.memo(function NotifyBanner() {
  const hasActivity = useHasOutfitActivity();
  const [isDismissed, setIsDismissed] = React.useState(false);
  const opacity = React.useRef(new Animated.Value(1)).current;

  // Show banner only when no analysis, no completed outfits, and no pending batch items
  if (isDismissed || hasActivity) return null;

  return (
    <Animated.View
      style={{
        opacity,
        shadowColor: "#00000040",
        shadowOpacity: 0.02,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 10,
      }}
      className="mx-[20px] mt-2 flex-row  items-center justify-between bg-[#101010] rounded-[16px] px-4 py-4"
    >
      <View className="flex-row items-center flex-1 pr-3">
        <IconBell size={24} color="#FFFFFF" strokeWidth={1.5} />
        <Text
          className="ml-3 text-[#FFFFFF] font-sans"
          style={{ fontSize: 12, lineHeight: 18, flex: 1 }}
        >
          You can switch apps or turn off your phone. {"\n"}
          We&apos;ll notify you when the analysis is done.
        </Text>
      </View>
      <Pressable
        onPress={() => {
          Animated.timing(opacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }).start(() => setIsDismissed(true));
        }}
        hitSlop={10}
        style={{
          padding: 4,
          backgroundColor: "rgba(255, 255, 255, 0.12)",
          borderRadius: 12,
        }}
      >
        <IconX size={16} color="#FFFFFF" strokeWidth={2} />
      </Pressable>
    </Animated.View>
  );
});

export const EmptyStyleBanner = React.memo(function EmptyStyleBanner() {
  const hasActivity = useHasOutfitActivity();

  // Show banner when no analysis and no completed outfits (stays visible even if upcoming event plan exists)
  if (hasActivity) return null;

  return (
    <View
      style={{
        shadowColor: "#00000040",
        shadowOpacity: 0.04,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 },
        elevation: 5,
      }}
      className="mx-[20px] mt-3 items-center justify-center bg-[#101010] rounded-[24px] px-4 py-6"
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          height: 80,
          width: 140,
          marginTop: -10,
        }}
      >
        {AVATAR_SOURCES.map((source, index) => (
          <AvatarCircle
            key={index}
            source={source}
            marginLeft={index === 0 ? 0 : -30}
          />
        ))}
      </View>
      <Text
        className="text-[#FFFFFF] mt-1 text-center font-TikTokSans16pt-Medium"
        style={{ fontSize: 12, lineHeight: 20 }}
      >
        Tap + add you first style look of the day
      </Text>
    </View>
  );
});
