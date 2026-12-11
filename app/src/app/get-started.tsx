import { Href, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { BrandLogo } from "@/shared/ui/BrandLogo";

export default function GetStartedScreen() {
  const router = useRouter();


  return (
    <LinearGradient
      colors={["#0C0B14", "#050508", "#030305"]}
      locations={[0, 0.35, 0.75]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.32, y: 1 }}
      className="flex-1"
    >
      <StatusBar style="light" />
      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <View className="flex-1 px-8 pb-6 pt-0">
          {/* Logo + Title */}
          <View className="flex-1 items-center justify-center">
            <View className="flex-row items-center mb-[60px]">
              <BrandLogo size="lg" />
            </View>

            {/* Taglines */}
            <View className="mt-16 w-full">
              <Text className="text-center text-[38px] font-semibold leading-[48px] tracking-tight text-[#8B98A5]">
                Not trends.Your style.
              </Text>
              <Text className="mt-2 text-center text-[27px] font-bold tracking-tight text-white">
                Your perfect look, every time.
              </Text>
            </View>
          </View>

          {/* Bottom CTA */}
          <View className="w-full">
            <TouchableOpacity
              onPress={() => {
                mixpanelAnalytics.captureEvent("onboarding_started");
                router.push("/(auth)/sign-in" as Href);
              }}
              activeOpacity={0.9}
              className="w-full items-center rounded-full bg-[#EFF3F4] py-5"
            >
              <Text className="text-base font-bold text-[#0F1419]">
                Get Started
              </Text>
            </TouchableOpacity>

            <Text className="mt-4 px-1 text-center font-semibold text-sm leading-5 text-[#8B98A5]">
              By continuing, you accept our{" "}
              <Text className="underline font-black text-white">Terms of Service</Text>{" "}
              and acknowledge our{" "}
              <Text className="underline font-black text-white">Privacy Policy</Text>. You
              can tap them to view details.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
