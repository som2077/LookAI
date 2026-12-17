import { mixpanelAnalytics } from "@/shared/telemetry/mixpanel";
import {
  ClothAnalysisResult,
  saveClothToWardrobe,
} from "@/features/wardrobe/api/saveClothToWardrobe";
import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { useAuth } from "@/shared/auth";
import { CameraPermissionGate } from "@/shared/ui/CameraPermissionGate";
import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import {
  IconBulb,
  IconCamera,
  IconCircleCheck,
  IconPhoto,
} from "@tabler/icons-react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function ClothScanScreen() {
  const router = useRouter();
  const { supabase } = useSupabase();
  const { userId } = useAuth();
  const addItem = useUserWardrobeStore((s) => s.addItem);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  // States
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progressText, setProgressText] = useState("");

  const [analysisResult, setAnalysisResult] =
    useState<ClothAnalysisResult | null>(null);
  const [formState, setFormState] = useState<any>({});

  // Refs
  const cameraRef = React.useRef<any>(null);

  const startAnalysis = async (base64Image: string) => {
    setIsLoading(true);
    try {
      setProgressText("⬆️ Uploading & Analyzing...");

      // Call Edge Function
      const response = await supabase.functions.invoke("analyze-cloth-item", {
        body: { base64Image },
      });

      if (response.error) {
        throw new Error(response.error.message || "Request failed");
      }

      const result = response.data;
      if (!result.success) {
        throw new Error(result.error || "Analysis failed");
      }

      setAnalysisResult(result);
      setFormState(result.form_fields || {});
      setProgressText("Ready to save");
    } catch (error: any) {
      console.error("Analysis error:", error);
      Alert.alert("Analysis Error", error.message);
    } finally {
      setIsLoading(false);
      setProgressText("");
      setIsCameraOpen(false);
    }
  };

  const handleCameraCapture = async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({
      base64: true,
      quality: 0.8,
    });
    if (photo.base64) {
      await startAnalysis(photo.base64);
    }
  };

  const pickFromGallery = async () => {
    // We can support multiple, but for MVP we process the first one
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      base64: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      // Process first image as an example
      const asset = result.assets[0];
      if (asset.base64) {
        await startAnalysis(asset.base64);
      }
    }
  };

  const handleSave = async () => {
    if (!analysisResult) return;

    let targetUserId = userId;
    if (!targetUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      targetUserId = user?.id ?? null;
    }

    if (!targetUserId) {
      Alert.alert("Authentication Required", "Please log in to save items to your wardrobe.");
      return;
    }

    setIsLoading(true);
    setProgressText("Saving to Wardrobe...");

    // Update the result with user's edits
    const finalResult = { ...analysisResult, form_fields: formState };

    const { success, error, itemId } = await saveClothToWardrobe(
      supabase,
      finalResult,
      "camera", // or gallery depending on source
      targetUserId,
    );

    setIsLoading(false);

    if (success) {
      mixpanelAnalytics.captureEvent("wardrobe_item_added", { source: "scan", category: formState.category || "Top" });
      addItem({
        id: itemId,
        userId: targetUserId,
        customName: formState.name || (formState.brand
          ? `${formState.brand} ${formState.category || "Item"}`
          : formState.category || "Item"),
        brand: formState.brand,
        category: formState.category || "Top",
        subCategory: formState.subCategory || "Other",
        primaryColor: formState.color,
        season: formState.season ? [formState.season] : ["All Season"],
        occasion: formState.occasion ? (Array.isArray(formState.occasion) ? formState.occasion : [formState.occasion]) : ["Casual"],
        careInstructions: formState.careInstructions,
        notes: formState.notes,
        rating: formState.rating ? parseInt(String(formState.rating)) : 5,
        imageUrl: analysisResult.bg_removed_url || analysisResult.original_url,
        originalImageUrl: analysisResult.original_url,
        confidence: 0.95,
        source: "camera",
      });

      Alert.alert("Success", "Item added to wardrobe!", [
        {
          text: "View Wardrobe",
          onPress: () => router.replace("/(root)/(tabs)/profile?tab=wardrobe" as never),
        },
        {
          text: "Scan Another",
          onPress: () => {
            setAnalysisResult(null);
            setFormState({});
          },
        },
      ]);
    } else {
      console.error("Save error:", error || "Failed to save cloth");
      Alert.alert("Save Error", error || "Failed to save cloth to database");
    }
  };

  if (isCameraOpen) {
    if (!cameraPermission?.granted) {
      return (
        <CameraPermissionGate
          description="Look AI needs camera access to scan and detect clothing items."
          onGrant={requestCameraPermission}
          onCancel={() => setIsCameraOpen(false)}
        />
      );
    }

    return (
      <View className="flex-1 bg-black">
        <CameraView style={{ flex: 1 }} ref={cameraRef} facing="back" />
        <View className="absolute bottom-10 w-full flex-row justify-around items-center px-6">
          <TouchableOpacity
            onPress={() => setIsCameraOpen(false)}
            className="bg-gray-800 p-4 rounded-full"
          >
            <Text className="text-white">Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleCameraCapture}
            className="bg-[#1D9E75] w-20 h-20 rounded-full border-4 border-white"
          />
        </View>
        {isLoading && (
          <View className="absolute inset-0 bg-black/70 items-center justify-center">
            <InstagramLoader size={42} />
            <Text className="text-white mt-4 font-semibold">
              {progressText}
            </Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#000000]">
      {isLoading ? (
        <View className="flex-1 items-center justify-center px-4">
          <InstagramLoader size={42} />
          <Text className="text-white mt-4 font-semibold">{progressText}</Text>
          <View className="mt-8 bg-[#16181C] border border-[#2F3336] p-4 rounded-2xl max-w-[85%] flex-row items-center gap-2">
            <IconBulb size={16} color="#F59E0B" strokeWidth={2} />
            <Text className="text-[#8B98A5] text-center flex-1">
              Tip: Ensure good lighting for better AI results.
            </Text>
          </View>
        </View>
      ) : analysisResult ? (
        <ScrollView
          className="flex-1 px-4 pt-10"
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {analysisResult.bg_removed_url && (
            <Image
              source={{ uri: analysisResult.bg_removed_url }}
              className="w-full h-64 rounded-2xl mb-6"
              resizeMode="contain"
            />
          )}

          <Text className="text-white text-xl font-bold mb-4">
            Item Details
          </Text>

          {Object.keys(formState).map((key) => (
            <View key={key} className="mb-4">
              <Text className="text-[#8B98A5] capitalize mb-2">{key}</Text>
              <TextInput
                className="bg-[#16181C] text-white px-4 py-3 rounded-xl border border-[#2F3336]"
                value={formState[key] || ""}
                onChangeText={(val) =>
                  setFormState({ ...formState, [key]: val })
                }
                multiline={key === "notes" || key === "careInstructions"}
              />
            </View>
          ))}

          <TouchableOpacity
            onPress={handleSave}
            className="bg-[#EFF3F4] py-4 rounded-full mt-4 flex-row justify-center items-center gap-2"
          >
            <IconCircleCheck size={20} color="#0F1419" strokeWidth={2.2} />
            <Text className="text-[#0F1419] font-bold text-base">
              Save to Wardrobe
            </Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center px-4">
          <Text className="text-white text-2xl font-bold mb-8">
            Add to Wardrobe
          </Text>

          <TouchableOpacity
            onPress={() => setIsCameraOpen(true)}
            className="bg-[#EFF3F4] w-full py-4 rounded-full flex-row justify-center items-center gap-2 mb-3"
          >
            <IconCamera size={20} color="#0F1419" strokeWidth={2} />
            <Text className="text-[#0F1419] font-bold text-base">
              Scan from Camera
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={pickFromGallery}
            className="bg-[#16181C] w-full py-4 rounded-full flex-row justify-center items-center gap-2 border border-[#2F3336]"
          >
            <IconPhoto size={20} color="#E7E9EA" strokeWidth={2} />
            <Text className="text-[#E7E9EA] font-bold text-base">
              Pick from Gallery
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
