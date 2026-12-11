import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { IconChevronLeft, IconDroplets, IconShoe, IconShirt, IconSparkles, IconSun, IconDeviceWatch, IconWind } from "@tabler/icons-react-native";
import React from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

function TrousersIcon({
  size = 24,
  color = "#2563EB",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Path
        d="M30,10 H70 L75,40 L90,90 H70 L60,50 H40 L30,90 H10 L25,40 Z"
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const OUTFIT_DATA = [
  {
    id: "top",
    label: "Top",
    name: "White Linen Shirt",
    icon: IconShirt,
    color: "#E7E9EA",
    bgColor: "#202327",
  },
  {
    id: "bottom",
    label: "Bottom",
    name: "Navy Cotton Trousers",
    icon: TrousersIcon,
    color: "#60A5FA",
    bgColor: "rgba(59,130,246,0.16)",
  },
  {
    id: "shoes",
    label: "Shoes",
    name: "Tan Loafers",
    icon: IconShoe,
    color: "#FBBF24",
    bgColor: "rgba(245,158,11,0.16)",
  },
  {
    id: "accessory",
    label: "Accessory",
    name: "Silver Watch",
    icon: IconDeviceWatch,
    color: "#A78BFA",
    bgColor: "rgba(124,106,255,0.16)",
  },
];

export default function LookAIScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-[#030305]" edges={["top"]}>
      <StatusBar style="light" />

      {/* Header */}
      <View className="flex-row items-center justify-between px-6 py-4 bg-[#030305] z-10">
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          className="w-11 h-11 rounded-full bg-[#16181C] items-center justify-center border border-[#2F3336]"
        >
          <IconChevronLeft size={22} color="#E7E9EA" />
        </TouchableOpacity>

        <View className="flex-row items-center justify-center gap-1.5 absolute left-0 right-0 -z-10">
          <IconSparkles size={20} color="#A78BFA" fill="#A78BFA" />
          <Text
            style={{
              fontFamily: "TikTokSans16pt-Bold",
              fontSize: 20,
              color: "#FFFFFF",
            }}
          >
            LookAI
          </Text>
        </View>

        <View className="w-11 h-11" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 10 }}
        className="flex-1 px-6"
      >
        {/* Weather Card */}
        <Animated.View
          entering={FadeInDown.duration(500).springify()}
          className="rounded-[32px] overflow-hidden border border-[#2F3336]"
        >
          <LinearGradient
            colors={["#1C1F26", "#16181C"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="p-6"
          >
            <View className="flex-row justify-between items-start">
              <View>
                <Text
                  style={{
                    fontFamily: "TikTokSans16pt-Medium",
                    fontSize: 13,
                    color: "#8B98A5",
                    letterSpacing: 0.5,
                  }}
                >
                  INDORE, IN
                </Text>
                <Text
                  style={{
                    fontFamily: "TikTokSans16pt-Bold",
                    fontSize: 56,
                    color: "#FFFFFF",
                    marginTop: 4,
                  }}
                >
                  32°
                </Text>
                <Text
                  style={{
                    fontFamily: "TikTokSans16pt-Bold",
                    fontSize: 16,
                    color: "#E7E9EA",
                    marginTop: 2,
                  }}
                >
                  Sunny & Clear
                </Text>
              </View>
              <IconSun
                size={64}
                color="#F59E0B"
                fill="#FDE68A"
                className="mt-2 mr-2"
              />
            </View>

            <View className="flex-row gap-3 mt-8">
              <View className="bg-[#202327] rounded-full px-4 py-2.5 flex-row items-center gap-2 border border-[#2F3336]">
                <IconDroplets size={16} color="#3B82F6" />
                <Text
                  style={{
                    fontFamily: "TikTokSans16pt-Bold",
                    fontSize: 12,
                    color: "#E7E9EA",
                  }}
                >
                  Humidity 40%
                </Text>
              </View>

              <View className="bg-[#202327] rounded-full px-4 py-2.5 flex-row items-center gap-2 border border-[#2F3336]">
                <IconWind size={16} color="#8B98A5" />
                <Text
                  style={{
                    fontFamily: "TikTokSans16pt-Bold",
                    fontSize: 12,
                    color: "#E7E9EA",
                  }}
                >
                  Wind 12km/h
                </Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* AI Insight Card */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(500).springify()}
          className="mt-6 rounded-[24px] overflow-hidden"
        >
          <LinearGradient
            colors={["rgba(124,106,255,0.18)", "rgba(124,106,255,0.08)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="p-5 border border-[rgba(124,106,255,0.32)] rounded-[24px]"
          >
            <View className="flex-row items-start gap-3">
              <View className="w-8 h-8 rounded-full bg-[#7C6AFF] items-center justify-center mt-1">
                <IconSparkles size={14} color="#FFFFFF" fill="#FFFFFF" />
              </View>
              <Text
                style={{
                  fontFamily: "TikTokSans16pt-Medium",
                  fontSize: 14,
                  color: "#E7E9EA",
                  lineHeight: 22,
                  flex: 1,
                }}
              >
                It&apos;s quite warm today. I recommend wearing breathable
                fabrics like cotton or linen. Stick to lighter colors to reflect
                the heat.
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Suggested Outfit Title */}
        <Animated.Text
          entering={FadeIn.delay(200).duration(400)}
          style={{
            fontFamily: "TikTokSans16pt-Bold",
            fontSize: 20,
            color: "#FFFFFF",
            marginTop: 32,
          }}
          className="mb-4"
        >
          Suggested Outfit
        </Animated.Text>

        {/* Outfit list items */}
        <View className="gap-3">
          {OUTFIT_DATA.map((item, index) => (
            <Animated.View
              key={item.id}
              entering={FadeInDown.delay(300 + index * 100)
                .duration(500)
                .springify()}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                className="bg-[#16181C] border border-[#2F3336] rounded-[24px] p-4 flex-row items-center"
              >
                <View
                  className="w-14 h-14 rounded-[18px] items-center justify-center mr-4"
                  style={{ backgroundColor: item.bgColor }}
                >
                  <item.icon size={26} color={item.color} strokeWidth={1.5} />
                </View>
                <View className="flex-1">
                  <Text
                    style={{
                      fontFamily: "TikTokSans16pt-Bold",
                      fontSize: 12,
                      color: "#71767B",
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                      marginBottom: 2,
                    }}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "TikTokSans16pt-Bold",
                      fontSize: 16,
                      color: "#FFFFFF",
                    }}
                  >
                    {item.name}
                  </Text>
                </View>

                {/* Simulated checkbox circle */}
                <View className="w-6 h-6 rounded-full border-2 border-[#2F3336] mr-2" />
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
