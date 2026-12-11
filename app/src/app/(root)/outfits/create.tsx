import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import { IconCheck, IconChevronLeft } from "@tabler/icons-react-native";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useLogWears } from "@/features/wardrobe/api/useLogWears";
import {
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CreateOutfitScreen() {
  const router = useRouter();
  const { items, addOutfit } = useUserWardrobeStore();

  const [name, setName] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { logWears } = useLogWears();

  const toggleSelection = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleSave = () => {
    if (selectedIds.size === 0) return;

    const idsArray = Array.from(selectedIds);
    addOutfit({
      name: name.trim() || "My Outfit",
      itemIds: idsArray,
    });
    
    // Log to Supabase wear_logs
    logWears(idsArray);
    
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#030305" }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={undefined}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 20,
              paddingBottom: 15,
            }}
          >
            <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
              <IconChevronLeft size={28} color="#E7E9EA" />
            </Pressable>
            <Text style={{ fontSize: 20, fontWeight: "600", color: "#FFFFFF" }}>
              New Outfit
            </Text>
            <Pressable
              onPress={handleSave}
              disabled={selectedIds.size === 0}
              style={{
                opacity: selectedIds.size === 0 ? 0.4 : 1,
                paddingHorizontal: 14,
                paddingVertical: 6,
                backgroundColor: "#EFF3F4",
                borderRadius: 16,
              }}
            >
              <Text style={{ color: "#0F1419", fontWeight: "700", fontSize: 14 }}>
                Save
              </Text>
            </Pressable>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          >
            {/* Name Input */}
            <View style={{ marginBottom: 24 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#E7E9EA",
                  marginBottom: 8,
                }}
              >
                Outfit Name
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Summer Beach Day"
                placeholderTextColor="#71767B"
                style={{
                  backgroundColor: "#16181C",
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  fontSize: 16,
                  color: "#E7E9EA",
                  borderWidth: 1,
                  borderColor: "#2F3336",
                }}
              />
            </View>

            {/* Selection Grid */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <Text
                style={{ fontSize: 18, fontWeight: "600", color: "#FFFFFF" }}
              >
                Select Items
              </Text>
              <Text style={{ fontSize: 14, color: "#8B98A5" }}>
                {selectedIds.size} selected
              </Text>
            </View>

            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 12,
                justifyContent: "space-between",
              }}
            >
              {items.map((item) => {
                const isSelected = selectedIds.has(item.id);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => toggleSelection(item.id)}
                    style={{
                      width: "48%",
                      aspectRatio: 3 / 4,
                      borderRadius: 16,
                      overflow: "hidden",
                      borderWidth: isSelected ? 3 : 1,
                      borderColor: isSelected ? "#1D9BF0" : "#2F3336",
                      backgroundColor: "#14161A",
                    }}
                  >
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={{ width: "100%", height: "100%" }}
                      resizeMode="cover"
                    />
                    {isSelected && (
                      <View
                        style={{
                          position: "absolute",
                          top: 8,
                          right: 8,
                          backgroundColor: "#0BB5FF",
                          borderRadius: 12,
                          padding: 4,
                        }}
                      >
                        <IconCheck size={16} color="#FFF" strokeWidth={3} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
