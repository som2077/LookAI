import { useOutfitAnalysisStore } from "@/features/ai-styling/model/outfit-analysis-store";
import { usePremiumLimits } from "@/features/payments/model/usePremiumLimits";
import { LabelAnalysis } from "@/features/scanning/api/ai-scan";
import { saveLabelToDatabase } from "@/features/scanning/api/save-label";
import { useScanHistoryStore } from "@/features/scanning/model/scan-history-store";
import { useSavedStore } from "@/features/wardrobe/model/saved-store";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { useAuth } from "@/shared/auth";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBleachOff,
  IconBookmark,
  IconCircleFilled,
  IconDotsVertical,
  IconIroning1,
  IconShirt,
  IconSparklesFilled,
  IconWashMachine,
  IconWind,
  IconX,
} from "@tabler/icons-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type LabelResultParams = {
  photoUri?: string;
  resultJson?: string;
  scanId?: string;
  outfitIndex?: string;
};

const DEFAULT_RESULT: LabelAnalysis = {
  is_valid_apparel: true,
  rejection_reason: null,
  care_symbols: [],
  title: null,
  instructions: null,
  label_standard_guess: "unclear",
  needs_user_review: true,
  review_notes: "Could not read label data",
};

export default function LabelResultScreen() {
  const router = useRouter();
  const [showMenu, setShowMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { supabase } = useSupabase();
  const { userId } = useAuth();
  const { canAddClothLabel, handleLimitReached } = usePremiumLimits();
  const params = useLocalSearchParams() as LabelResultParams;
  const addScan = useScanHistoryStore((s) => s.addScan);
  const removeScan = useScanHistoryStore((s) => s.removeScan);
  const scans = useScanHistoryStore((s) => s.scans);
  const removeOutfit = useOutfitAnalysisStore((s) => s.removeOutfit);
  const startAnalysis = useOutfitAnalysisStore((s) => s.startAnalysis);
  const addSavedItem = useSavedStore((s) => s.addSavedItem);
  const insets = useSafeAreaInsets();

  const scanData = params.scanId
    ? scans.find((s) => s.id === params.scanId)
    : null;
  const photoUri = scanData?.thumbnail || params.photoUri;

  const formattedTime = (
    scanData?.date ? new Date(scanData.date) : new Date()
  ).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const [result] = useState<LabelAnalysis>(() => {
    try {
      if (scanData && scanData.result) {
        return {
          ...DEFAULT_RESULT,
          ...(scanData.result as unknown as LabelAnalysis),
        };
      }
      if (!params.resultJson) return DEFAULT_RESULT;
      const parsed = JSON.parse(params.resultJson);
      return { ...DEFAULT_RESULT, ...(parsed || {}) };
    } catch {
      return DEFAULT_RESULT;
    }
  });

  useEffect(() => {
    if (params.resultJson && params.photoUri && !params.scanId) {
      if (!canAddClothLabel) {
        handleLimitReached("cloth_label");
        return;
      }
      addScan({
        type: "label",
        thumbnail: params.photoUri,
        date: new Date().toISOString(),
        result: result as unknown as Record<string, unknown>,
        isFavorite: false,
      });
    }
  }, [canAddClothLabel, handleLimitReached]);

  const handleSave = async () => {
    if (photoUri && userId) {
      setIsSaving(true);
      const success = await saveLabelToDatabase({
        supabase,
        userId,
        photoUri,
        analysis: result,
      });
      setIsSaving(false);
      if (success) {
        addSavedItem({
          id: `label-${Date.now()}`,
          name: "Care Label",
          occasion: "cloth label",
          wears: 0,
          image: photoUri,
          match: 100,
          tags: ["cloth label"],
          saveType: "label",
        });
      } else {
        Alert.alert("Error", "Failed to save label to database.");
        return;
      }
    } else if (!userId) {
      Alert.alert("Error", "You must be logged in to save.");
      return;
    }
    if (params.outfitIndex) removeOutfit(parseInt(params.outfitIndex));
    router.replace("/(root)/(tabs)" as never);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000000" }}>
      {isSaving && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.8)",
            zIndex: 100,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <InstagramLoader size={42} />
        </View>
      )}
      <StatusBar style="light" />

      {/* Absolute Floating Header */}
      <View
        style={{
          position: "absolute",
          top: insets.top + 0.1,
          left: 0,
          right: 0,
          zIndex: 10,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 20,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 45,
            height: 45,
            borderRadius: 25,
            backgroundColor: "rgba(22,24,28,0.85)",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.14)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <IconArrowLeft size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={{ fontSize: 20, fontWeight: "500", color: "#FFFFFF" }}>
          Care Label Result
        </Text>
        <Pressable
          onPress={() => setShowMenu(true)}
          style={{
            width: 45,
            height: 45,
            borderRadius: 25,
            backgroundColor: "rgba(22,24,28,0.85)",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.14)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <IconDotsVertical size={22} color="#FFFFFF" />
        </Pressable>
      </View>

      {showMenu && (
        <Modal
          transparent
          visible
          animationType="fade"
          onRequestClose={() => setShowMenu(false)}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setShowMenu(false)}>
            <View
              style={{
                position: "absolute",
                top: insets.top + 50,
                right: 40,
                backgroundColor: "#16181C",
                borderRadius: 12,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.45,
                shadowRadius: 16,
                elevation: 8,
                minWidth: 140,
                paddingVertical: 4,
                borderWidth: 1,
                borderColor: "#2F3336",
              }}
            >
              <Pressable
                style={{ paddingVertical: 12, paddingHorizontal: 16 }}
                onPress={() => {
                  setShowMenu(false);
                  if (params.scanId) removeScan(params.scanId);
                  if (params.outfitIndex)
                    removeOutfit(parseInt(params.outfitIndex));
                  router.replace("/(root)/(tabs)" as never);
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    color: "#EF4444",
                    fontWeight: "500",
                  }}
                >
                  Delete
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      )}

      {/* Top Background/Image */}
      <View style={{ flex: 1, backgroundColor: "#000000" }}>
        {photoUri ? (
          <>
            <Pressable
              onPress={() => setIsFullscreen(true)}
              style={{ flex: 1 }}
            >
              <Image
                source={{ uri: photoUri }}
                style={{ width: "100%", height: "55%" }}
                resizeMode="cover"
              />
            </Pressable>

            <Modal
              visible={isFullscreen}
              transparent={true}
              animationType="fade"
              onRequestClose={() => setIsFullscreen(false)}
            >
              <View
                style={{
                  flex: 1,
                  backgroundColor: "rgba(0,0,0,0.9)",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Pressable
                  style={{
                    position: "absolute",
                    top: 50,
                    right: 20,
                    zIndex: 10,
                    padding: 8,
                  }}
                  onPress={() => setIsFullscreen(false)}
                >
                  <IconX size={32} color="#FFFFFF" />
                </Pressable>
                <Image
                  source={{ uri: photoUri }}
                  style={{ width: "100%", height: "80%" }}
                  resizeMode="contain"
                />
              </View>
            </Modal>
          </>
        ) : (
          <View style={{ height: "55%" }} />
        )}
      </View>

      {/* Bottom Sheet Container */}
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "60%",
          backgroundColor: "#000000",
          borderTopWidth: 1,
          borderTopColor: "#2F3336",
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          paddingTop: 24,
          paddingHorizontal: 20,
        }}
      >
        {/* Time Pill and Bookmark */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <View
            style={{
              backgroundColor: "#16181C",
              borderWidth: 1,
              borderColor: "#2F3336",
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "600", color: "#8B98A5" }}>
              {formattedTime}
            </Text>
          </View>
          {result.is_valid_apparel !== false && (<Pressable
            onPress={handleSave}
            style={{
              width: 33,
              height: 33,
              borderRadius: 18,
              backgroundColor: "#16181C",
              borderWidth: 1,
              borderColor: "#2F3336",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <IconBookmark size={20} color="#E7E9EA" />
          </Pressable>)}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120 }}
        >

          {result.is_valid_apparel === false ? (
            <View style={{ marginTop: 20, alignItems: "center", paddingHorizontal: 20 }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(239,68,68,0.16)", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                <IconAlertTriangle size={32} color="#EF4444" />
              </View>
              <Text style={{ fontSize: 20, fontWeight: "700", color: "#FFFFFF", textAlign: "center", marginBottom: 8 }}>
                Invalid Label
              </Text>
              <Text style={{ fontSize: 15, color: "#8B98A5", textAlign: "center", lineHeight: 22, marginBottom: 32 }}>
                {result.rejection_reason || "This does not appear to be a clothing, footwear, or accessory label. Please scan a valid apparel label."}
              </Text>

              <Pressable
                onPress={() => router.back()}
                style={{
                  backgroundColor: "#EFF3F4",
                  paddingVertical: 16,
                  paddingHorizontal: 32,
                  borderRadius: 28,
                  width: "100%",
                  alignItems: "center"
                }}
              >
                <Text style={{ color: "#0F1419", fontSize: 16, fontWeight: "700" }}>
                  Try Again
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Warnings */}
              {result.needs_user_review && (
                <View
                  style={{
                    marginBottom: 16,
                    backgroundColor: "rgba(239,68,68,0.14)",
                    padding: 16,
                    borderRadius: 16,
                    flexDirection: "row",
                    alignItems: "flex-start",
                    borderWidth: 1,
                    borderColor: "rgba(239,68,68,0.35)",
                  }}
                >
                  <IconAlertTriangle
                    size={20}
                    color="#EF4444"
                    style={{ marginTop: 2, marginRight: 10 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: "#F87171",
                        fontWeight: "700",
                        marginBottom: 4,
                      }}
                    >
                      Review Needed
                    </Text>
                    <Text
                      style={{ color: "#FCA5A5", fontSize: 13, lineHeight: 18 }}
                    >
                      {result.review_notes ||
                        "The AI could not confidently read all symbols or standards."}
                    </Text>
                  </View>
                </View>
              )}

              {/* Care Symbols List */}
              {result.care_symbols && result.care_symbols.length > 0 && (
                <View
                  style={{
                    marginBottom: 16,
                    backgroundColor: "#16181C",
                    borderWidth: 1,
                    borderColor: "#2F3336",
                    padding: 16,
                    borderRadius: 16,
                  }}
                >
                  {result.title && (
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 18,
                  fontWeight: "800",
                  marginBottom: 4,
                }}
              >
                {result.title}
              </Text>
            )}
            <Text
              style={{
                color: "#8B98A5",
                fontSize: 16,
                fontWeight: "700",
                marginBottom: 12,
              }}
            >
              Care Instructions
            </Text>
                  {result.care_symbols.map((symbol) => (
                    <View
                      key={symbol.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        marginBottom: 12,
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          alignItems: "center",
                          marginRight: 12,
                          marginTop: 2,
                        }}
                      >
                        
                        {symbol.category === "washing" ? <IconWashMachine size={22} color="#8B98A5" /> :
                         symbol.category === "ironing" ? <IconIroning1 size={22} color="#8B98A5" /> :
                         symbol.category === "bleaching" ? <IconBleachOff size={22} color="#8B98A5" /> :
                         symbol.category === "drying" ? <IconWind size={22} color="#8B98A5" /> :
                         symbol.category === "professional_care" ? <IconShirt size={22} color="#8B98A5" /> :
                         symbol.category === "wringing" ? <IconShirt size={22} color="#8B98A5" /> :
                         symbol.category === "dry_cleaning" ? <IconShirt size={22} color="#8B98A5" /> :
                         <IconCircleFilled size={22} color="#8B98A5" />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: "700",
                            color: "#E7E9EA",
                            lineHeight: 20,
                          }}
                        >
                          {symbol.label}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12,
                            color: "#71767B",
                            marginTop: 4,
                            textTransform: "capitalize",
                          }}
                        >
                          {symbol.category.replace("_", " ")}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Instructions */}
              {result.instructions && (
                <View
                  style={{
                    backgroundColor: "#16181C",
                    borderWidth: 1,
                    borderColor: "#2F3336",
                    borderRadius: 16,
                    padding: 16,
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontSize: 14,
                      fontWeight: "700",
                      marginBottom: 8,
                    }}
                  >
                    AI Care Notes
                  </Text>
                  <Text style={{ color: "#8B98A5", fontSize: 13, lineHeight: 20 }}>
                    {result.instructions}
                  </Text>
                </View>
              )}
            </>
          )}
        </ScrollView>

        {/* Fixed Footer */}
        {result.is_valid_apparel !== false && (<View
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            paddingHorizontal: 20,
            paddingVertical: 16,
            paddingBottom: insets.bottom > 0 ? insets.bottom + 8 : 24,
            backgroundColor: "rgba(0,0,0,0.94)",
            borderTopWidth: 1,
            borderColor: "#2F3336",
            flexDirection: "row",
            justifyContent: "space-between",
          }}
        >
          <Pressable
            style={{
              flex: 1,
              marginRight: 8,
              borderWidth: 1,
              borderColor: "#2F3336",
              backgroundColor: "#16181C",
              borderRadius: 28,
              paddingVertical: 16,
              alignItems: "center",
            }}
            onPress={() => {
              if (photoUri) {
                startAnalysis(photoUri, "label");
                router.replace("/(root)/(tabs)" as never);
              }
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <IconSparklesFilled size={20} color="#E7E9EA" />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#E7E9EA",
                  marginLeft: 6,
                }}
              >
                Fix Scan
              </Text>
            </View>
          </Pressable>
          <Pressable
            style={{
              flex: 1,
              marginLeft: 8,
              backgroundColor: "#EFF3F4",
              borderRadius: 28,
              paddingVertical: 16,
              alignItems: "center",
            }}
            onPress={() => {
              router.replace("/(root)/(tabs)" as never);
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: "#0F1419",
              }}
            >
              Done
            </Text>
          </Pressable>
        </View>)}
      </View>
    </View>
  );
}
