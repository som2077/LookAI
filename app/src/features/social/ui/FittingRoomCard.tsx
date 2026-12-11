import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  IconFlame,
  IconHanger,
  IconMessageCircle,
  IconSend,
  IconSparkles,
  IconThumbDown,
  IconThumbUp,
} from "@tabler/icons-react-native";
import { useRouter } from "expo-router";
import { useTryOnCacheStore } from "@/features/profile/model/phia-profile-store";
import { useSharedCartStore } from "../model/phia-shared-cart-store";
import { COLORS } from "@/shared/theme/tokens";
import { GlassSurface } from "@/shared/ui/GlassSurface";

type Comment = {
  id: string;
  user: string;
  text: string;
  time: string;
  likes: number;
};

const MOCK_COMMENTS: Comment[] = [
  {
    id: "c1",
    user: "Ava M.",
    text: "obsessed, this is giving main character energy",
    time: "2m",
    likes: 12,
  },
  {
    id: "c2",
    user: "Jordan K.",
    text: "idk the fit looks kinda off to me ngl",
    time: "5m",
    likes: 4,
  },
];

export function FittingRoomCard({
  itemId,
  itemName,
  imageUrl,
  brand = "LookAI Squad",
}: {
  itemId: string;
  itemName: string;
  imageUrl: string;
  brand?: string;
}) {
  const router = useRouter();
  const publishCart = useSharedCartStore((s) => s.publishCart);
  const hydrateCartFeedback = useSharedCartStore((s) => s.hydrateCartFeedback);
  const addCartVote = useSharedCartStore((s) => s.addVote);
  const addCartComment = useSharedCartStore((s) => s.addComment);
  const syncedCart = useSharedCartStore((s) => s.carts[`post-${itemId}`]);
  const tryOnResults = useTryOnCacheStore((s) => s.getTryOn(imageUrl));

  const [cop, setCop] = useState(14);
  const [drop, setDrop] = useState(3);
  const [userVote, setUserVote] = useState<"cop" | "drop" | null>(null);
  const [comments, setComments] = useState<Comment[]>(MOCK_COMMENTS);
  const [commentText, setCommentText] = useState("");
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const cartId = `post-${itemId}`;

  useEffect(() => {
    publishCart(cartId, [
      {
        id: itemId,
        name: itemName,
        brand,
        imageUrl,
        linkUrl: "",
      },
    ]);
    void hydrateCartFeedback(cartId, itemId);
  }, [cartId, itemId, itemName, brand, imageUrl, publishCart, hydrateCartFeedback]);

  useEffect(() => {
    const votes = syncedCart?.votes[itemId];
    if (votes && (votes.cop > 0 || votes.drop > 0)) {
      setCop(votes.cop);
      setDrop(votes.drop);
    }
    const remoteComments = syncedCart?.comments[itemId];
    if (remoteComments && remoteComments.length > 0) {
      setComments(remoteComments);
    }
  }, [syncedCart, itemId]);

  const total = cop + drop || 1;
  const heatPct = Math.round((cop / total) * 100);

  const handleVote = (vote: "cop" | "drop") => {
    let nextCop = cop;
    let nextDrop = drop;
    if (userVote === "cop") nextCop--;
    if (userVote === "drop") nextDrop--;
    const nextVote = userVote === vote ? null : vote;
    if (nextVote === "cop") nextCop++;
    if (nextVote === "drop") nextDrop++;
    setCop(nextCop);
    setDrop(nextDrop);
    setUserVote(nextVote);
    if (nextVote) {
      addCartVote(cartId, itemId, nextVote);
    }
  };

  const handleAddComment = () => {
    const trimmed = commentText.trim();
    if (!trimmed) return;
    const newComment: Comment = {
      id: `c-${Date.now()}`,
      user: "You",
      text: trimmed,
      time: "now",
      likes: 0,
    };
    setComments((prev) => [...prev, newComment]);
    addCartComment(cartId, itemId, { ...newComment, source: "main" });
    setCommentText("");
  };

  const handleGenerateSummary = async () => {
    if (aiSummary) {
      setAiSummary(null);
      return;
    }
    setAiLoading(true);
    const summaries = [
      `bestie the squad is split on this ${itemName} fr fr. some say it's giving slay but others think it's giving npc energy. overall vibes: mid to fire depending on ur aura`,
      `ok so the ${itemName} is lowkey a serve according to the squad. the haters are just not seeing the vision tbh. cop verdict: it's a yes from us no cap`,
      `the squad is DIVIDED on this one. half said it's an instant cop and the other half is unsure. conclusion: wear it with confidence and it'll eat`,
    ];
    await new Promise((r) => setTimeout(r, 700));
    setAiSummary(summaries[Math.floor(Math.random() * summaries.length)]);
    setAiLoading(false);
  };

  return (
    <GlassSurface
      variant="card"
      intensity={28}
      borderRadius={20}
      style={{ marginHorizontal: 16, marginTop: 18, padding: 16, gap: 14 }}
    >
      {/* Header + Heat % */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <IconFlame size={18} color="#F97316" />
          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: COLORS.textPrimary,
            }}
          >
            Fitting Room Verdict
          </Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            backgroundColor: "rgba(249, 115, 22, 0.14)",
            borderWidth: 1,
            borderColor: "rgba(249, 115, 22, 0.35)",
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "700", color: "#FB923C" }}>
            {heatPct}% Heat
          </Text>
          {tryOnResults.length > 0 ? (
            <Text style={{ fontSize: 10, color: COLORS.textMuted }}>
              · {tryOnResults.length} Try-On cached
            </Text>
          ) : null}
        </View>
      </View>

      {/* Cop / Drop buttons */}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Pressable
          onPress={() => handleVote("cop")}
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            paddingVertical: 11,
            borderRadius: 14,
            borderWidth: 1,
            backgroundColor:
              userVote === "cop" ? "rgba(52, 211, 153, 0.16)" : COLORS.bgElevated,
            borderColor:
              userVote === "cop" ? "#34D399" : COLORS.borderHairline,
          }}
        >
          <IconThumbUp
            size={16}
            color={userVote === "cop" ? "#34D399" : COLORS.textPrimary}
          />
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: userVote === "cop" ? "#34D399" : COLORS.textPrimary,
            }}
          >
            Cop ({cop})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => handleVote("drop")}
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            paddingVertical: 11,
            borderRadius: 14,
            borderWidth: 1,
            backgroundColor:
              userVote === "drop" ? "rgba(248, 113, 113, 0.16)" : COLORS.bgElevated,
            borderColor:
              userVote === "drop" ? "#F87171" : COLORS.borderHairline,
          }}
        >
          <IconThumbDown
            size={16}
            color={userVote === "drop" ? "#F87171" : COLORS.textPrimary}
          />
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: userVote === "drop" ? "#F87171" : COLORS.textPrimary,
            }}
          >
            Drop ({drop})
          </Text>
        </Pressable>

        <Pressable
          onPress={handleGenerateSummary}
          style={{
            paddingHorizontal: 14,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            borderRadius: 14,
            borderWidth: 1,
            backgroundColor: "rgba(124, 106, 255, 0.14)",
            borderColor: "rgba(124, 106, 255, 0.35)",
          }}
        >
          {aiLoading ? (
            <ActivityIndicator size="small" color="#A78BFA" />
          ) : (
            <IconSparkles size={16} color="#A78BFA" />
          )}
          <Text style={{ fontSize: 12, fontWeight: "700", color: "#C4B5FD" }}>
            AI
          </Text>
        </Pressable>

        {imageUrl ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/(root)/(ai-features)/outfit",
                params: { garmentUri: imageUrl },
              } as never)
            }
            style={{
              paddingHorizontal: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              borderRadius: 14,
              borderWidth: 1,
              backgroundColor: COLORS.bgElevated,
              borderColor: COLORS.borderHairline,
            }}
          >
            <IconHanger size={15} color={COLORS.textPrimary} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: COLORS.textPrimary }}>
              Try On
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* AI Summary box */}
      {aiSummary ? (
        <View
          style={{
            backgroundColor: "rgba(124, 106, 255, 0.1)",
            borderWidth: 1,
            borderColor: "rgba(124, 106, 255, 0.28)",
            borderRadius: 12,
            padding: 12,
          }}
        >
          <Text style={{ fontSize: 12, color: COLORS.textPrimary, lineHeight: 18 }}>
            {aiSummary}
          </Text>
        </View>
      ) : null}

      {/* Squad Chat */}
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <IconMessageCircle size={14} color={COLORS.textMuted} />
          <Text style={{ fontSize: 12, fontWeight: "600", color: COLORS.textMuted }}>
            Squad Chat ({comments.length})
          </Text>
        </View>

        {comments.map((c) => (
          <View
            key={c.id}
            style={{
              backgroundColor: COLORS.bgElevated,
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 8,
              borderWidth: 1,
              borderColor: COLORS.borderHairline,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 2,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: COLORS.textPrimary }}>
                {c.user}
              </Text>
              <Text style={{ fontSize: 11, color: COLORS.textMuted }}>{c.time}</Text>
            </View>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>{c.text}</Text>
          </View>
        ))}

        {/* Comment composer */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginTop: 4,
          }}
        >
          <TextInput
            value={commentText}
            onChangeText={setCommentText}
            placeholder="Drop your verdict..."
            placeholderTextColor={COLORS.textMuted}
            onSubmitEditing={handleAddComment}
            style={{
              flex: 1,
              backgroundColor: COLORS.bgElevated,
              borderWidth: 1,
              borderColor: COLORS.borderHairline,
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 8,
              fontSize: 13,
              color: COLORS.textPrimary,
            }}
          />
          <Pressable
            onPress={handleAddComment}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: COLORS.ctaWhite,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <IconSend size={16} color="#0F1419" />
          </Pressable>
        </View>
      </View>
    </GlassSurface>
  );
}
