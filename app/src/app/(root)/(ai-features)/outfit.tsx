import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import { trackAiUsage } from "@/shared/telemetry/ai-usage";
import { useRevenueCat } from "@/features/payments/model/useRevenueCat";
import { BrandLogo } from "@/shared/ui/BrandLogo";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { showToast } from "@/shared/ui/toast-store";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { useProfileStore, useTryOnCacheStore } from "@/features/profile/model/phia-profile-store";
import { recordShopRewardToSupabase } from "@/features/shopping";
import * as WebBrowser from "expo-web-browser";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconDownload,
  IconExternalLink,
  IconHanger,
  IconPencil,
  IconShare,
  IconSparklesFilled,
  IconUser,
  IconCamera,
  IconPhoto,
  IconX,
  IconHelp,
  IconCloudUpload,
  IconHome,
  IconPlus,
} from "@tabler/icons-react-native";


import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import * as MediaLibrary from "expo-media-library";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { StatusBar } from "expo-status-bar";
import { Image as ExpoImage } from "expo-image";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Constants ────────────────────────────────────────────────────────────────

const LOADING_PHRASES = [
  "Analyzing styling parameters...",
  "Synthesizing clothing geometry...",
  "Running diffusion models...",
  "Finalizing virtual try-on...",
];

// ─── Main Outfit Screen ───────────────────────────────────────────────────────

export default function OutfitScreen() {
  const router = useRouter();
  const {
    garmentUri,
    productTitle,
    productBrand,
    productPrice,
    productUrl,
  } = useLocalSearchParams<{
    garmentUri?: string;
    productTitle?: string;
    productBrand?: string;
    productPrice?: string;
    productUrl?: string;
  }>();
  const insets = useSafeAreaInsets();

  const handleDownload = async () => {
    try {
      if (!resultImageUrl) {
        Alert.alert("No Image", "Please generate an outfit first.");
        return;
      }
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission needed",
          "Please grant permission to save the file to your gallery.",
        );
        return;
      }

      const filename = resultImageUrl.split("/").pop() || "outfit.jpg";
      const fileUri = `${FileSystem.documentDirectory}${filename}`;
      const downloadedFile = await FileSystem.downloadAsync(
        resultImageUrl,
        fileUri,
      );

      if (downloadedFile.uri) {
        await MediaLibrary.saveToLibraryAsync(downloadedFile.uri);
        setShowSuccessModal(true);
      }
    } catch (e) {
      console.error("Failed to download try-on image:", e);
      showError("Failed to save.");
    }
  };

  const handleShare = async () => {
    try {
      if (!resultImageUrl) {
        Alert.alert("No Image", "Please generate an outfit first.");
        return;
      }
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert("Error", "Sharing is not available on this device");
        return;
      }

      const filename = resultImageUrl.split("/").pop() || "outfit.jpg";
      const fileUri = `${FileSystem.documentDirectory}${filename}`;
      const downloadedFile = await FileSystem.downloadAsync(
        resultImageUrl,
        fileUri,
      );

      if (downloadedFile.uri) {
        await Sharing.shareAsync(downloadedFile.uri);
      }
    } catch (e) {
      console.error("Failed to share try-on image:", e);
      showError("Failed to share.");
    }
  };

  const { supabase } = useSupabase();
  const { isPro } = useRevenueCat();
  const [loading, setLoading] = useState(false);
  const [loadingPhraseIndex, setLoadingPhraseIndex] = useState(0);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const showError = (msg: string) => {
    showToast("error", msg);
  };

  // Outfit States
  const savedPersonPhoto = useProfileStore(
    (s) => s.preferences.photos["full-body"]?.[0] ?? s.preferences.photos.selfie?.[0] ?? null,
  );
  const [personImage, setPersonImage] = useState<string | null>(savedPersonPhoto);
  const [outfitImage, setOutfitImage] = useState<string | null>(
    typeof garmentUri === "string" && garmentUri.length > 0 ? garmentUri : null,
  );
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (typeof garmentUri === "string" && garmentUri.length > 0) {
      setOutfitImage(garmentUri);
    }
  }, [garmentUri]);


  // Toggles (assume user will wire UI later as they mentioned)
  const [garmentPhotoType] = useState<
    "model" | "flat-lay"
  >("model");
  const [garmentCategory] = useState<
    "tops" | "bottoms" | "footwear"
  >("tops");

  const handleSelectImage = (setImage: (uri: string) => void) => {
    Alert.alert("Select Image", "Choose an option", [
      {
        text: "Take Photo",
        onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== "granted") {
            Alert.alert("Permission needed", "Please grant camera permission.");
            return;
          }
          let result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [3, 4],
            quality: 0.8,
          });
          if (!result.canceled) {
            setImage(result.assets[0].uri);
          }
        },
      },
      {
        text: "Choose from Gallery",
        onPress: async () => {
          let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [3, 4],
            quality: 0.8,
          });
          if (!result.canceled) {
            setImage(result.assets[0].uri);
          }
        },
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]);
  };

  // Loading Phrase cycle
  useEffect(() => {
    let interval: any;
    if (loading) {
      setLoadingPhraseIndex(0);
      interval = setInterval(() => {
        setLoadingPhraseIndex((prev) => (prev + 1) % LOADING_PHRASES.length);
      }, 300);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleGenerate = useCallback(async () => {
    if (!isPro) {
      router.push("/(root)/(subscription)/subscription");
      return;
    }

    if (!personImage || !outfitImage) {
      Alert.alert(
        "Missing Images",
        "Please select both a person image and an outfit image.",
      );
      return;
    }

    setLoading(true);
    const startTime = Date.now();

    try {
      // 1. Helper function to upload image to Supabase Storage (reuse HTTPS URLs directly)
      const uploadImage = async (uri: string, folder: string) => {
        if (uri.startsWith("http://") || uri.startsWith("https://")) {
          return uri;
        }
        const fileName = `${Date.now()}_${uri.split("/").pop()}`;
        const filePath = `${folder}/${fileName}`;

        // Read the local file as base64 to avoid React Native fetch Blob issues
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: "base64",
        });
        const arrayBuffer = Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer;

        const { error } = await supabase.storage
          .from("try-on-uploads")
          .upload(filePath, arrayBuffer, {
            contentType: "image/jpeg",
          });

        if (error) throw error;

        // Get public URL
        const { data: publicUrlData } = supabase.storage
          .from("try-on-uploads")
          .getPublicUrl(filePath);

        return publicUrlData.publicUrl;
      };

      // 2. Upload both images
      const personImageUrl = await uploadImage(personImage, "person");
      const garmentImageUrl = await uploadImage(outfitImage, "garment");

      // 3. Call Supabase Edge Function
      const { data, error } = await supabase.functions.invoke(
        "virtual-try-on",
        {
          body: {
            person_image_url: personImageUrl,
            garment_image_url: garmentImageUrl,
            garment_photo_type: garmentPhotoType,
            garment_category: garmentCategory,
          },
        },
      );

      if (error) {
        throw new Error(error.message || "Failed to invoke edge function");
      }
      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.resultUrl) {
        setResultImageUrl(data.resultUrl);
        useTryOnCacheStore
          .getState()
          .saveTryOn(outfitImage, [{ label: garmentCategory, src: data.resultUrl }]);
        mixpanelAnalytics.captureEvent("try_on_generation_completed", { duration_ms: Date.now() - startTime, success: true });
        // Track AI usage for the profile section (fire-and-forget).
        void trackAiUsage("virtual_try_on", {
          status: "completed",
          duration_ms: Date.now() - startTime,
        });
      } else {
        throw new Error("No result URL returned from AI");
      }
    } catch (e: any) {
      console.error("Virtual try-on generation failed:", e);
      Alert.alert(
        "Generation Failed",
        e.message || "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    personImage,
    outfitImage,
    garmentPhotoType,
    garmentCategory,
    supabase,
    isPro,
    router,
  ]);

  return (
    <View style={{ flex: 1, backgroundColor: "#000000" }}>
      <StatusBar style="light" />
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 24,
            paddingTop: 10,
            paddingBottom: 24,
            zIndex: 10,
          }}
        >
          <BrandLogo size="md" />
          <View style={{ width: 64, height: 28, borderRadius: 14, backgroundColor: "#16181C", borderWidth: 1, borderColor: "#2F3336" }} />
        </View>

        {loading ? (
          /* Loading State */
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 32,
            }}
          >
            <InstagramLoader size={44} />
            <Text
              style={{
                fontSize: 18,
                fontWeight: "700",
                color: "#FFFFFF",
                marginTop: 24,
              }}
            >
              AI Stylist is planning...
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: "#8B98A5",
                marginTop: 8,
                textAlign: "center",
              }}
            >
              {LOADING_PHRASES[loadingPhraseIndex]}
            </Text>
          </View>
        ) : resultImageUrl ? (
          /* Final Result State */
          <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: 24 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: "#16181C",
                borderWidth: 1,
                borderColor: "#2F3336",
                borderRadius: 32,
                padding: 16,
                overflow: "hidden",
                marginBottom: 20,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "flex-end",
                  gap: 12,
                  marginBottom: 16,
                  zIndex: 10,
                }}
              >
                <Pressable
                  onPress={handleShare}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: "#202327",
                    borderWidth: 1,
                    borderColor: "#2F3336",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconShare size={20} color="#E7E9EA" />
                </Pressable>
                <Pressable
                  onPress={handleDownload}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: "#202327",
                    borderWidth: 1,
                    borderColor: "#2F3336",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconDownload size={20} color="#E7E9EA" />
                </Pressable>
              </View>

              <View
                style={{
                  flex: 1,
                  backgroundColor: "#14161A",
                  borderRadius: 24,
                  overflow: "hidden",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                  <ExpoImage
                    source={{ uri: resultImageUrl }}
                    style={{ flex: 1, width: "100%" }}
                    contentFit="cover"
                  />
              </View>
            </View>
            {productUrl ? (
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Pressable
                  onPress={() => setResultImageUrl(null)}
                  style={{
                    flex: 1,
                    backgroundColor: "#16181C",
                    borderWidth: 1,
                    borderColor: "#2F3336",
                    borderRadius: 50,
                    paddingVertical: 16,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: "#EFF3F4", fontWeight: "700", fontSize: 15 }}>
                    Go Back
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    void recordShopRewardToSupabase({
                      merchant: productBrand || "Store",
                      points: 25,
                    });
                    void WebBrowser.openBrowserAsync(productUrl);
                  }}
                  style={{
                    flex: 1.4,
                    flexDirection: "row",
                    gap: 6,
                    backgroundColor: "#EFF3F4",
                    borderRadius: 50,
                    paddingVertical: 16,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconExternalLink size={17} color="#0F1419" />
                  <Text
                    numberOfLines={1}
                    style={{ color: "#0F1419", fontWeight: "800", fontSize: 15 }}
                  >
                    {productPrice
                      ? `Buy Deal · $${productPrice}`
                      : productTitle
                        ? "Buy Deal"
                        : "Shop Item"}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={() => setResultImageUrl(null)}
                style={{
                  width: "100%",
                  backgroundColor: "#EFF3F4",
                  borderRadius: 50,
                  paddingVertical: 18,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: "#0F1419", fontWeight: "700", fontSize: 16 }}>
                  Go Back
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          /* Input Steps */
          <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 20 }}>
            {/* Person Card */}
            <Pressable
              onPress={() => handleSelectImage(setPersonImage)}
              style={{
                flex: 1,
                backgroundColor: "#16181C",
                borderWidth: 1,
                borderColor: "#2F3336",
                borderRadius: 32,
                marginBottom: 12,
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              {personImage ? (
                <ExpoImage
                  source={{ uri: personImage }}
                  style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
                  contentFit="cover"
                />
              ) : (
                <View style={{ alignItems: "center", padding: 24 }}>
                  {/* Placeholder Illustration */}
                  <View style={{ width: 100, height: 130, marginBottom: 24, position: "relative" }}>
                    <View style={{ position: "absolute", top: 10, right: -10, width: "100%", height: "100%", borderWidth: 1, borderColor: "#2F3336", borderRadius: 20 }} />
                    <View style={{ position: "absolute", top: 5, right: -5, width: "100%", height: "100%", borderWidth: 1, borderColor: "#536471", borderRadius: 20 }} />
                    <View style={{ width: "100%", height: "100%", borderWidth: 1.5, borderColor: "#71767B", borderRadius: 20, backgroundColor: "#202327", alignItems: "center", justifyContent: "center" }}>
                      <IconUser size={48} color="#8B98A5" />
                    </View>
                  </View>
                  <Text style={{ fontSize: 18, fontWeight: "700", color: "#FFFFFF", marginBottom: 6 }}>
                    Upload Your Own Photo
                  </Text>
                  <Text style={{ fontSize: 14, color: "#8B98A5" }}>
                    Select or take a photo to start
                  </Text>
                </View>
              )}
              
              {/* Plus Button */}
              {!personImage && (
                <View style={{ position: "absolute", bottom: 20, left: 0, right: 0, alignItems: "center" }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#202327", borderWidth: 1, borderColor: "#2F3336", alignItems: "center", justifyContent: "center" }}>
                    <IconPlus size={20} color="#E7E9EA" />
                  </View>
                </View>
              )}
            </Pressable>

            {/* Outfit Card */}
            <Pressable
              onPress={() => handleSelectImage(setOutfitImage)}
              style={{
                flex: 1,
                backgroundColor: "#16181C",
                borderWidth: 1,
                borderColor: "#2F3336",
                borderRadius: 32,
                marginTop: 12,
                marginBottom: 24,
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              {outfitImage ? (
                <ExpoImage
                  source={{ uri: outfitImage }}
                  style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
                  contentFit="cover"
                />
              ) : (
                <View style={{ alignItems: "center", padding: 24 }}>
                  {/* Placeholder Illustration */}
                  <View style={{ width: 100, height: 130, marginBottom: 24, position: "relative" }}>
                    <View style={{ position: "absolute", top: 10, right: -10, width: "100%", height: "100%", borderWidth: 1, borderColor: "#2F3336", borderRadius: 20 }} />
                    <View style={{ position: "absolute", top: 5, right: -5, width: "100%", height: "100%", borderWidth: 1, borderColor: "#536471", borderRadius: 20 }} />
                    <View style={{ width: "100%", height: "100%", borderWidth: 1.5, borderColor: "#71767B", borderRadius: 20, backgroundColor: "#202327", alignItems: "center", justifyContent: "center" }}>
                      <IconHanger size={48} color="#8B98A5" />
                    </View>
                  </View>
                  <Text style={{ fontSize: 18, fontWeight: "700", color: "#FFFFFF", marginBottom: 6 }}>
                    Upload Your Outfit Image
                  </Text>
                  <Text style={{ fontSize: 14, color: "#8B98A5" }}>
                    Upload or snap a photo to try on
                  </Text>
                </View>
              )}
              
              {/* Plus Button */}
              {!outfitImage && (
                <View style={{ position: "absolute", bottom: 20, left: 0, right: 0, alignItems: "center" }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#202327", borderWidth: 1, borderColor: "#2F3336", alignItems: "center", justifyContent: "center" }}>
                    <IconPlus size={20} color="#E7E9EA" />
                  </View>
                </View>
              )}
            </Pressable>

            {/* Bottom Actions */}
            <View style={{ flexDirection: "row", gap: 16 }}>
              <Pressable
                onPress={() => router.replace("/(root)/(tabs)" as never)}
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: "#16181C",
                  borderWidth: 1,
                  borderColor: "#2F3336",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IconHome size={26} color="#FFFFFF" strokeWidth={2} />
              </Pressable>
              
              <Pressable
                onPress={() => {
                  if (personImage && outfitImage) {
                    handleGenerate();
                  } else {
                    Alert.alert("Missing Images", "Please upload both your photo and outfit.");
                  }
                }}
                style={{
                  flex: 1,
                  backgroundColor: "#EFF3F4",
                  borderRadius: 28,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                }}
              >
                <IconSparklesFilled size={20} color="#0F1419" />
                <Text style={{ color: "#0F1419", fontWeight: "700", fontSize: 16 }}>
                  Generated Try On
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Success Modal */}
        <Modal
          visible={showSuccessModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowSuccessModal(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.72)",
              justifyContent: "center",
              alignItems: "center",
              padding: 24,
            }}
          >
            <View
              style={{
                backgroundColor: "#16181C",
                borderWidth: 1,
                borderColor: "#2F3336",
                borderRadius: 24,
                padding: 32,
                alignItems: "center",
                width: "100%",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.45,
                shadowRadius: 16,
                elevation: 8,
              }}
            >
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: "rgba(0,186,124,0.16)",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                <IconCheck size={32} color="#00BA7C" />
              </View>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: "700",
                  color: "#FFFFFF",
                  marginBottom: 8,
                }}
              >
                Success!
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: "#8B98A5",
                  textAlign: "center",
                  marginBottom: 24,
                }}
              >
                Image successfully saved to your gallery.
              </Text>

              <Pressable
                onPress={() => setShowSuccessModal(false)}
                style={{
                  backgroundColor: "#EFF3F4",
                  borderRadius: 50,
                  width: "100%",
                  paddingVertical: 16,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#0F1419",
                  }}
                >
                  OK
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}
