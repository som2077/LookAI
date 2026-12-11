/**
 * LookAI Dark + Frosted Glass Design Tokens
 * Twitter / X "Lights Out" OLED black + translucent glass surfaces.
 */

export const COLORS = {
  // Base OLED canvases
  bgCanvas: "#030305",
  bgElevated: "#16181C",
  bgSubtle: "#1D1F23",
  bgHover: "#202327",
  bgDeepViolet: "#0E0D16",

  // Frosted glass overlays (paired with BlurView tint="dark")
  glassCard: "rgba(22, 24, 28, 0.72)",
  glassChrome: "rgba(10, 10, 12, 0.78)",
  glassSubtle: "rgba(255, 255, 255, 0.06)",
  glassPill: "rgba(255, 255, 255, 0.11)",
  glassStrong: "rgba(22, 24, 28, 0.88)",

  // Hairlines & borders (X-style crisp lines)
  borderHairline: "#2F3336",
  borderGlass: "rgba(255, 255, 255, 0.13)",
  borderGlassSoft: "rgba(255, 255, 255, 0.08)",
  borderActive: "rgba(124, 106, 255, 0.55)",

  // Typography
  textPrimary: "#E7E9EA",
  textPure: "#FFFFFF",
  textSecondary: "#71767B",
  textMuted: "#536471",
  textInverse: "#0F1419",

  // Accents & Brand
  accentViolet: "#7C6AFF",
  accentVioletSoft: "rgba(124, 106, 255, 0.16)",
  accentBlue: "#1D9BF0",
  accentBlueSoft: "rgba(29, 155, 240, 0.14)",
  accentMint: "#5ECFC2",
  ctaWhite: "#EFF3F4",
  ctaWhiteText: "#0F1419",

  // Status
  success: "#00BA7C",
  successBg: "rgba(0, 186, 124, 0.14)",
  warn: "#F59E0B",
  warnBg: "rgba(245, 158, 11, 0.14)",
  danger: "#F4212E",
  dangerBg: "rgba(244, 33, 46, 0.14)",

  // Backdrop ambient gradients
  ambientGlowTop: "rgba(29, 155, 240, 0.10)",
  ambientGlowViolet: "rgba(124, 106, 255, 0.14)",
} as const;

export type GlassVariant = "card" | "chrome" | "subtle" | "strong";

export const GLASS_PRESETS: Record<
  GlassVariant,
  { intensity: number; overlay: string; borderColor: string }
> = {
  subtle: {
    intensity: 28,
    overlay: COLORS.glassSubtle,
    borderColor: COLORS.borderGlassSoft,
  },
  card: {
    intensity: 45,
    overlay: COLORS.glassCard,
    borderColor: COLORS.borderGlass,
  },
  chrome: {
    intensity: 60,
    overlay: COLORS.glassChrome,
    borderColor: COLORS.borderGlass,
  },
  strong: {
    intensity: 75,
    overlay: COLORS.glassStrong,
    borderColor: COLORS.borderGlass,
  },
};

export const DARK_SHADOW = {
  shadowColor: "#000000",
  shadowOpacity: 0.45,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 10 },
  elevation: 8,
} as const;
