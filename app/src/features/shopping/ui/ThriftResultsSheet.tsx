import { COLORS } from "@/shared/theme/tokens";
import {
  GlassSheetBackground,
  renderGlassBackdrop,
} from "@/shared/ui/GlassBottomSheet";
import BottomSheet, {
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import {
  IconAlertCircle,
  IconCamera,
  IconCheck,
  IconCopy,
  IconExternalLink,
  IconHanger,
  IconRefresh,
  IconScale,
  IconSparkles,
  IconX,
} from "@tabler/icons-react-native";
import * as Clipboard from "expo-clipboard";
import * as WebBrowser from "expo-web-browser";
import React, { forwardRef, useMemo, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { buildPhiaQueryString, buildPhiaSearchUrl } from "../lib/phia-search";
import type { ConfidenceLevel, IdentificationResult } from "../model/thrift-schema";

interface ThriftResultsSheetProps {
  result: IdentificationResult | null;
  error: string | null;
  imageUri: string | null;
  onClose: () => void;
  onRetry: () => void;
  onCompareInApp?: (query: string, result: IdentificationResult) => void;
  onShouldIBuy?: (result: IdentificationResult) => void;
  onSaveToWardrobe?: (result: IdentificationResult) => void;
  onTryOn?: (imageUri: string, result: IdentificationResult) => void;
}

const CONFIDENCE_STYLES: Record<
  ConfidenceLevel,
  { bg: string; border: string; text: string }
> = {
  high: {
    bg: COLORS.successBg,
    border: COLORS.success,
    text: COLORS.success,
  },
  medium: {
    bg: COLORS.warnBg,
    border: COLORS.warn,
    text: COLORS.warn,
  },
  low: {
    bg: COLORS.dangerBg,
    border: COLORS.danger,
    text: COLORS.danger,
  },
  none: {
    bg: COLORS.glassSubtle,
    border: COLORS.borderHairline,
    text: COLORS.textSecondary,
  },
};

export const ThriftResultsSheet = forwardRef<BottomSheet, ThriftResultsSheetProps>(
  function ThriftResultsSheet(
    {
      result,
      error,
      imageUri,
      onClose,
      onRetry,
      onCompareInApp,
      onShouldIBuy,
      onSaveToWardrobe,
      onTryOn,
    },
    ref,
  ) {
    const snapPoints = useMemo(() => ["42%", "74%", "92%"], []);
    const [copied, setCopied] = useState(false);

    const searchUrl = result ? buildPhiaSearchUrl(result) : null;
    const queryString = result ? buildPhiaQueryString(result) : "";

    const handleCopy = async () => {
      if (!result) return;
      const summary = [
        `${result.brand} ${result.productName ?? result.subcategory}`.trim(),
        `Category: ${result.category} / ${result.subcategory}`,
        `Color: ${result.color} | Material: ${result.material ?? "Unknown"} | Style: ${result.style}`,
        searchUrl ? `Phia Search: ${searchUrl}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      await Clipboard.setStringAsync(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    };

    const handleOpenPhia = async () => {
      if (!searchUrl) return;
      await WebBrowser.openBrowserAsync(searchUrl);
    };

    return (
      <BottomSheet
        ref={ref}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        onClose={onClose}
        backgroundComponent={GlassSheetBackground}
        backdropComponent={(props: BottomSheetBackdropProps) =>
          renderGlassBackdrop(props, 0, -1)
        }
        handleIndicatorStyle={{
          backgroundColor: "rgba(255, 255, 255, 0.28)",
          width: 38,
        }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}
        >
          {error ? (
            <View style={{ alignItems: "center", paddingVertical: 24, gap: 12 }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: COLORS.dangerBg,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconAlertCircle size={28} color={COLORS.danger} />
              </View>
              <Text
                style={{
                  color: COLORS.textPure,
                  fontSize: 18,
                  fontWeight: "700",
                }}
              >
                Identification failed
              </Text>
              <Text
                style={{
                  color: COLORS.textSecondary,
                  fontSize: 13,
                  textAlign: "center",
                }}
              >
                {error}
              </Text>
              <Pressable
                onPress={onRetry}
                style={{
                  marginTop: 8,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  backgroundColor: COLORS.accentViolet,
                  borderRadius: 14,
                  paddingHorizontal: 22,
                  paddingVertical: 12,
                }}
              >
                <IconRefresh size={18} color={COLORS.textPure} />
                <Text
                  style={{ color: COLORS.textPure, fontWeight: "700", fontSize: 14 }}
                >
                  Try Again
                </Text>
              </Pressable>
            </View>
          ) : !result ? null : !result.identified ? (
            <View style={{ alignItems: "center", paddingVertical: 24, gap: 12 }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: COLORS.glassSubtle,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconCamera size={28} color={COLORS.textSecondary} />
              </View>
              <Text
                style={{
                  color: COLORS.textPure,
                  fontSize: 18,
                  fontWeight: "700",
                }}
              >
                Couldn&apos;t identify this item
              </Text>
              <Text
                style={{
                  color: COLORS.textSecondary,
                  fontSize: 13,
                  textAlign: "center",
                }}
              >
                {result.reasoning}
              </Text>
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  style={{ width: 84, height: 84, borderRadius: 14, marginTop: 4 }}
                />
              ) : null}
              <Pressable
                onPress={onRetry}
                style={{
                  marginTop: 8,
                  backgroundColor: COLORS.ctaWhite,
                  borderRadius: 14,
                  paddingHorizontal: 24,
                  paddingVertical: 12,
                }}
              >
                <Text
                  style={{
                    color: COLORS.ctaWhiteText,
                    fontWeight: "700",
                    fontSize: 14,
                  }}
                >
                  Take Another Photo
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 16 }}>
              {/* Header */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View
                    style={{
                      backgroundColor: COLORS.accentVioletSoft,
                      borderWidth: 1,
                      borderColor: COLORS.borderActive,
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text
                      style={{
                        color: COLORS.accentViolet,
                        fontSize: 11,
                        fontWeight: "700",
                      }}
                    >
                      {result.category} · {result.subcategory}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pressable
                    onPress={handleCopy}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: COLORS.bgElevated,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {copied ? (
                      <IconCheck size={16} color={COLORS.success} />
                    ) : (
                      <IconCopy size={16} color={COLORS.textPrimary} />
                    )}
                  </Pressable>
                  <Pressable
                    onPress={onClose}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: COLORS.bgElevated,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <IconX size={16} color={COLORS.textPrimary} />
                  </Pressable>
                </View>
              </View>

              {/* Hero row with thumbnail + brand + productName */}
              <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
                {imageUri ? (
                  <Image
                    source={{ uri: imageUri }}
                    style={{
                      width: 78,
                      height: 78,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: COLORS.borderHairline,
                    }}
                  />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: COLORS.textPure,
                      fontSize: 22,
                      fontWeight: "800",
                    }}
                  >
                    {result.brand || result.subcategory}
                  </Text>
                  {result.productName ? (
                    <Text
                      style={{
                        color: COLORS.textPrimary,
                        fontSize: 15,
                        fontWeight: "600",
                        marginTop: 2,
                      }}
                    >
                      {result.productName}
                    </Text>
                  ) : null}
                  <Text
                    style={{
                      color: COLORS.textSecondary,
                      fontSize: 12,
                      marginTop: 4,
                    }}
                  >
                    {result.style} · {result.color}
                  </Text>
                </View>
              </View>

              {/* Attributes grid */}
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 10,
                  backgroundColor: COLORS.bgElevated,
                  borderRadius: 16,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: COLORS.borderHairline,
                }}
              >
                <AttributeCell label="Color" value={result.color} />
                <AttributeCell
                  label="Material"
                  value={result.material ?? "Unknown"}
                />
                <AttributeCell label="Pattern" value={result.pattern} />
                <AttributeCell label="Style" value={result.style} />
              </View>

              {/* Confidence Badges */}
              <View style={{ flexDirection: "row", gap: 10 }}>
                <ConfidencePill label="Brand" level={result.confidence.brand} />
                <ConfidencePill
                  label="Material"
                  level={result.confidence.material}
                />
              </View>

              {/* Reasoning */}
              <Text
                style={{
                  color: COLORS.textSecondary,
                  fontSize: 13,
                  lineHeight: 19,
                }}
              >
                {result.reasoning}
              </Text>

              {/* Action Buttons */}
              <View style={{ gap: 10, marginTop: 4 }}>
                {onCompareInApp && queryString ? (
                  <Pressable
                    onPress={() => onCompareInApp(queryString, result)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      backgroundColor: COLORS.accentViolet,
                      borderRadius: 16,
                      paddingVertical: 14,
                    }}
                  >
                    <IconScale size={18} color={COLORS.textPure} />
                    <Text
                      style={{
                        color: COLORS.textPure,
                        fontSize: 15,
                        fontWeight: "700",
                      }}
                    >
                      Compare Prices & Secondhand
                    </Text>
                  </Pressable>
                ) : null}

                {searchUrl ? (
                  <Pressable
                    onPress={handleOpenPhia}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      backgroundColor: "#7E22CE",
                      borderRadius: 16,
                      paddingVertical: 14,
                    }}
                  >
                    <IconExternalLink size={18} color={COLORS.textPure} />
                    <Text
                      style={{
                        color: COLORS.textPure,
                        fontSize: 15,
                        fontWeight: "700",
                      }}
                    >
                      Search on Phia
                    </Text>
                  </Pressable>
                ) : null}

                <View style={{ flexDirection: "row", gap: 10 }}>
                  {onShouldIBuy ? (
                    <Pressable
                      onPress={() => onShouldIBuy(result)}
                      style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        backgroundColor: COLORS.bgElevated,
                        borderWidth: 1,
                        borderColor: COLORS.borderGlass,
                        borderRadius: 14,
                        paddingVertical: 12,
                      }}
                    >
                      <IconSparkles size={16} color={COLORS.accentMint} />
                      <Text
                        style={{
                          color: COLORS.textPrimary,
                          fontSize: 13,
                          fontWeight: "700",
                        }}
                      >
                        Should I Buy?
                      </Text>
                    </Pressable>
                  ) : null}

                  {onTryOn && imageUri ? (
                    <Pressable
                      onPress={() => onTryOn(imageUri, result)}
                      style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        backgroundColor: COLORS.bgElevated,
                        borderWidth: 1,
                        borderColor: COLORS.borderGlass,
                        borderRadius: 14,
                        paddingVertical: 12,
                      }}
                    >
                      <IconSparkles size={16} color={COLORS.accentBlue} />
                      <Text
                        style={{
                          color: COLORS.textPrimary,
                          fontSize: 13,
                          fontWeight: "700",
                        }}
                      >
                        Try On
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={{ flexDirection: "row", gap: 10 }}>
                  {onSaveToWardrobe ? (
                    <Pressable
                      onPress={() => onSaveToWardrobe(result)}
                      style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        backgroundColor: COLORS.ctaWhite,
                        borderRadius: 14,
                        paddingVertical: 12,
                      }}
                    >
                      <IconHanger size={16} color={COLORS.ctaWhiteText} />
                      <Text
                        style={{
                          color: COLORS.ctaWhiteText,
                          fontSize: 13,
                          fontWeight: "700",
                        }}
                      >
                        Save to Wardrobe
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={onRetry}
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      backgroundColor: COLORS.bgSubtle,
                      borderWidth: 1,
                      borderColor: COLORS.borderHairline,
                      borderRadius: 14,
                      paddingVertical: 12,
                    }}
                  >
                    <IconRefresh size={16} color={COLORS.textPrimary} />
                    <Text
                      style={{
                        color: COLORS.textPrimary,
                        fontSize: 13,
                        fontWeight: "700",
                      }}
                    >
                      Retake
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    );
  },
);

function AttributeCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ width: "47%" }}>
      <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>{label}</Text>
      <Text
        style={{
          color: COLORS.textPrimary,
          fontSize: 14,
          fontWeight: "600",
          marginTop: 2,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function ConfidencePill({
  label,
  level,
}: {
  label: string;
  level: ConfidenceLevel;
}) {
  const palette = CONFIDENCE_STYLES[level];
  return (
    <View
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 5,
      }}
    >
      <Text style={{ color: palette.text, fontSize: 12, fontWeight: "700" }}>
        {label}: {level}
      </Text>
    </View>
  );
}
