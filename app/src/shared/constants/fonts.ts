// Font configuration for Inter (Twitter / X Chirp-style crisp sans-serif)

import {
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
} from "@expo-google-fonts/bricolage-grotesque";
import {
  Inter_300Light,
  Inter_300Light_Italic,
  Inter_400Regular,
  Inter_400Regular_Italic,
  Inter_500Medium,
  Inter_500Medium_Italic,
  Inter_600SemiBold,
  Inter_600SemiBold_Italic,
  Inter_700Bold,
  Inter_700Bold_Italic,
  Inter_800ExtraBold,
  Inter_800ExtraBold_Italic,
  Inter_900Black,
  Inter_900Black_Italic,
} from "@expo-google-fonts/inter";

export const FONTS = {
  // Inter (Primary Twitter/X-style UI Font)
  normal: "Inter_400Regular",
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semiBold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extraBold: "Inter_800ExtraBold",
  black: "Inter_900Black",

  // Italic & Secondary
  italic: "Inter_400Regular_Italic",
  regularItalic: "Inter_400Regular_Italic",
  light: "Inter_300Light",
  lightItalic: "Inter_300Light_Italic",
} as const;

// Font file mapping for useFonts hook
// Legacy BricolageGrotesque / TikTokSans keys are aliased to Inter so existing screens render consistently.
export const FONT_ASSETS = {
  BrandBricolage_700Bold: BricolageGrotesque_700Bold,
  BrandBricolage_800ExtraBold: BricolageGrotesque_800ExtraBold,
  Inter_300Light: Inter_300Light,
  Inter_300Light_Italic: Inter_300Light_Italic,
  Inter_400Regular: Inter_400Regular,
  Inter_400Regular_Italic: Inter_400Regular_Italic,
  Inter_500Medium: Inter_500Medium,
  Inter_600SemiBold: Inter_600SemiBold,
  Inter_700Bold: Inter_700Bold,
  Inter_800ExtraBold: Inter_800ExtraBold,
  Inter_900Black: Inter_900Black,
  BricolageGrotesque_400Regular: Inter_400Regular,
  BricolageGrotesque_500Medium: Inter_500Medium,
  BricolageGrotesque_600SemiBold: Inter_600SemiBold,
  BricolageGrotesque_700Bold: Inter_700Bold,
  BricolageGrotesque_800ExtraBold: Inter_800ExtraBold,
  "TikTokSans16pt-Regular": Inter_400Regular,
  "TikTokSans16pt-RegularItalic": Inter_400Regular_Italic,
  "TikTokSans16pt-Light": Inter_300Light,
  "TikTokSans16pt-LightItalic": Inter_300Light_Italic,
  "TikTokSans16pt-Medium": Inter_500Medium,
  "TikTokSans16pt-MediumItalic": Inter_500Medium_Italic,
  "TikTokSans16pt-SemiBold": Inter_600SemiBold,
  "TikTokSans16pt-SemiBoldItalic": Inter_600SemiBold_Italic,
  "TikTokSans16pt-Bold": Inter_700Bold,
  "TikTokSans16pt-BoldItalic": Inter_700Bold_Italic,
  "TikTokSans16pt-ExtraBold": Inter_800ExtraBold,
  "TikTokSans16pt-ExtraBoldItalic": Inter_800ExtraBold_Italic,
  "TikTokSans16pt-Black": Inter_900Black,
  "TikTokSans16pt-BlackItalic": Inter_900Black_Italic,
  "SansitaOne-Regular": Inter_700Bold,
};

export type FontFamily = (typeof FONTS)[keyof typeof FONTS];
