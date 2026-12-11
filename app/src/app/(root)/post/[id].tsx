import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  TouchableOpacity,
  Share,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { IconChevronLeft, IconHeart, IconMessageCircle, IconShare, IconDots, IconPin, IconDownload, IconLayoutGrid } from "@tabler/icons-react-native";
import { StatusBar } from "expo-status-bar";
import { useCommunityPosts } from "@/features/social/api/useCommunityPosts";
import { FittingRoomCard } from "@/features/social/ui/FittingRoomCard";

export default function PostDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Extract params passed from explore.tsx
  const { id, image, user, avatar, likes: initialLikesParam, caption } = params;

  const [isOptionsVisible, setIsOptionsVisible] = useState(false);
  
  const { posts, likedPostIds, toggleLike } = useCommunityPosts();
  
  // Find the real-time post data if available, otherwise fallback to params
  const realtimePost = posts.find((p) => p.id === id);
  const isLiked = likedPostIds.has(id as string);
  
  // Compute actual like count from realtime data or fallback to params
  const displayedLikes = realtimePost ? realtimePost.likes_count : parseInt((initialLikesParam as string) || "0", 10);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this amazing look by ${user || "Style Explorer"}: ${image}`,
      });
    } catch (error) {
      console.log(error);
    }
  };

  const handleComment = () => {
    Alert.alert("Comments", "Comment section is opening...");
  };

  const handleLikePress = async () => {
    try {
      await toggleLike(id as string);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "#000000" }}
      edges={["top"]}
    >
      <StatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Top Image Section */}
        <View style={{ margin: 6, height: 450, position: "relative" }}>
          <Image
            source={{
              uri:
                (image as string) ||
                "https://images.unsplash.com/photo-1434389678232-068a8ebce4ea?w=400&q=80",
            }}
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 23,
            }}
            contentFit="cover"
          />

          {/* Back Button Overlay */}
          <View style={{ position: "absolute", top: 10, left: 10 }}>
            <Pressable
              onPress={() => router.back()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 15,
                backgroundColor: "rgba(22, 24, 28, 0.78)",
                borderWidth: 1,
                borderColor: "rgba(255, 255, 255, 0.16)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconChevronLeft color="#FFFFFF" size={28} />
            </Pressable>
          </View>
        </View>

        {/* Action Bar (Like, Comment, Share, More, Save) */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 5,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
            <TouchableOpacity
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              onPress={handleLikePress}
            >
              <IconHeart
                color={isLiked ? "#F4212E" : "#E7E9EA"}
                fill={isLiked ? "#F4212E" : "transparent"}
                size={24}
                strokeWidth={2.5}
              />
              <Text style={{ fontWeight: "700", fontSize: 14, color: "#E7E9EA" }}>
                {displayedLikes}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              onPress={handleComment}
            >
              <IconMessageCircle color="#E7E9EA" size={24} strokeWidth={2.5} />
              <Text style={{ fontWeight: "700", fontSize: 14, color: "#E7E9EA" }}>133</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleShare}>
              <IconShare color="#E7E9EA" size={24} strokeWidth={2.5} />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setIsOptionsVisible(true)}>
              <IconDots color="#E7E9EA" size={24} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <Pressable
            style={{
              backgroundColor: "#EFF3F4",
              paddingHorizontal: 20,
              paddingVertical: 10,
              borderRadius: 24,
            }}
          >
            <Text style={{ color: "#0F1419", fontWeight: "700", fontSize: 15 }}>
              Save
            </Text>
          </Pressable>
        </View>

        {/* Creator IconInfoCircle */}
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 7,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Image
            source={{
              uri: (avatar as string) || "https://i.pravatar.cc/80?img=1",
            }}
            style={{ width: 32, height: 32, borderRadius: 16 }}
            contentFit="cover"
          />
          <Text
            style={{
              fontWeight: "600",
              fontSize: 13,
              color: "#E7E9EA",
              flex: 1,
            }}
            numberOfLines={1}
          >
            {user || "Style Explorer"}
          </Text>
        </View>

        {/* Post Title & Caption */}
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
            flexDirection: "row",
            alignItems: "flex-start",
          }}
        >
          <Text
            style={{
              flex: 1,
              fontSize: 16,
              fontWeight: "600",
              color: "#E7E9EA",
              lineHeight: 24,
            }}
          >
            {caption || "My latest style creation ✨"}
          </Text>
          {/* <View
            style={{
              backgroundColor: "#E9E9E9",
              borderRadius: 12,
              padding: 4,
              marginLeft: 8,
              marginTop: 4,
            }}
          >
            <ChevronDown color="#1D1A27" size={16} strokeWidth={3} />
          </View> */}
        </View>
        {/* <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <Text style={{ fontSize: 14, color: "#4A4A4A", lineHeight: 20 }}>
            💸 Earn Passive Income ($20–$40 a day Here is the link 🖇️
            https://manneshesh...{" "}
            <Text style={{ fontWeight: "700", color: "#1D1A27" }}>
              View all comments
            </Text>
          </Text>
        </View> */}

        {/* Phia-Signal Fitting Room (Cop/Drop, Heat %, Squad Chat, AI Summary) */}
        <FittingRoomCard
          itemId={String(id || "post")}
          itemName={String(caption || "Featured Outfit")}
          imageUrl={String(image || "")}
          brand={String(user || "LookAI Squad")}
        />

        {/* Visit Site Button */}
        <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
          <Pressable
            style={{
              backgroundColor: "#16181C",
              borderWidth: 1,
              borderColor: "#2F3336",
              width: "100%",
              paddingVertical: 14,
              borderRadius: 24,
              alignItems: "center",
            }}
          >
            <Text style={{ fontWeight: "700", fontSize: 16, color: "#E7E9EA" }}>
              Visit Profile
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Options Modal */}
      <Modal
        visible={isOptionsVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsOptionsVisible(false)}
        statusBarTranslucent={true}
      >
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <Pressable
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
            }}
            onPress={() => setIsOptionsVisible(false)}
          />
          <SafeAreaView
            edges={["bottom"]}
            style={{
              backgroundColor: "#16181C",
              borderTopWidth: 1,
              borderTopColor: "rgba(255, 255, 255, 0.12)",
              borderTopLeftRadius: 30,
              borderTopRightRadius: 30,
              paddingTop: 20,
              paddingBottom: 40,
              paddingHorizontal: 24,
              minHeight: 300,
            }}
          >
            <View style={{ alignItems: "center", marginBottom: 15 }}>
              <View
                style={{
                  width: 40,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: "#2F3336",
                }}
              />
            </View>

            <View style={{ alignItems: "center", marginBottom: 20 }}>
              <Image
                source={{
                  uri:
                    (image as string) ||
                    "https://images.unsplash.com/photo-1434389678232-068a8ebce4ea?w=400&q=80",
                }}
                style={{ width: 60, height: 80, borderRadius: 8 }}
              />
              <Text
                style={{
                  marginTop: 16,
                  fontSize: 15,
                  color: "#E7E9EA",
                  fontWeight: "600",
                }}
              >
                This look is inspired by your recent activity
              </Text>
            </View>

            <View style={{ gap: 24, marginTop: 10 }}>
              <TouchableOpacity
                style={{ flexDirection: "row", alignItems: "center", gap: 16 }}
              >
                <IconPin size={24} color="#E7E9EA" />
                <Text
                  style={{ fontSize: 18, fontWeight: "600", color: "#E7E9EA" }}
                >
                  Save
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flexDirection: "row", alignItems: "center", gap: 16 }}
              >
                <IconShare size={24} color="#E7E9EA" />
                <Text
                  style={{ fontSize: 18, fontWeight: "600", color: "#E7E9EA" }}
                >
                  Share
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flexDirection: "row", alignItems: "center", gap: 16 }}
              >
                <IconDownload size={24} color="#E7E9EA" />
                <Text
                  style={{ fontSize: 18, fontWeight: "600", color: "#E7E9EA" }}
                >
                  IconDownload image
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flexDirection: "row", alignItems: "center", gap: 16 }}
              >
                <IconLayoutGrid size={24} color="#E7E9EA" />
                <Text
                  style={{ fontSize: 18, fontWeight: "600", color: "#E7E9EA" }}
                >
                  Add to collage
                </Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
