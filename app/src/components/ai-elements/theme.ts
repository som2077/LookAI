/**
 * Design tokens for AI Elements-style components.
 * Light theme for v1. Structure allows additive dark mode later
 * (wrap in `getTheme(mode)` returning the same shape).
 *
 * Aesthetic: atelier mood-board. Warm paper background, deep clay
 * accent, hairline rules. Feels like a curator's table, not a chat
 * app. Every value below has a reason rooted in the product (your
 * actual clothes, not generic AI).
 */

export const colors = {
  // Surfaces — X "Lights Out" OLED dark + elevated slate
  bg: "#000000",
  surface: "#16181C", // assistant panel / elevated card
  surfaceMuted: "#202327", // subtle surface / hover / skeleton
  border: "#2F3336",
  borderSubtle: "rgba(255,255,255,0.12)",

  // Text
  text: "#E7E9EA",
  textMuted: "#8B98A5",
  textSubtle: "#71767B",
  textInverse: "#0F1419",

  // Accents
  userBubble: "#1D9BF0", // high-contrast X blue user bubble (or #202327)
  focus: "#EFF3F4",
  warn: "#F59E0B",
  warnBg: "rgba(245,158,11,0.14)",
  warnBorder: "rgba(245,158,11,0.35)",
  success: "#00BA7C",
  error: "#F4212E",

  // Brand
  brand: "#7C6AFF",
  brandBg: "rgba(124,106,255,0.16)",

  // Status badges
  statusPending: "#71767B",
  statusRunning: "#1D9BF0",
  statusDone: "#00BA7C",
  statusError: "#F4212E",
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const font = {
  body: 15,
  small: 13,
  caption: 11,
  h2: 17,
  code: 13,
} as const;

export const motion = {
  fast: 150,
  base: 220,
  slow: 320,
} as const;

export const theme = { colors, space, radii, font, motion };
export type Theme = typeof theme;

// Font family map for Bricolage Grotesque (matches SectionPrimitives)
export const FONT_FAMILY: Record<string, string> = {
  "400": "BricolageGrotesque_400Regular",
  "500": "BricolageGrotesque_500Medium",
  "600": "BricolageGrotesque_600SemiBold",
  "700": "BricolageGrotesque_700Bold",
  "800": "BricolageGrotesque_800ExtraBold",
};
