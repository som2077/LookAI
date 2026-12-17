import { COLORS } from "@/shared/theme/tokens";
import { IconCoins, IconGift, IconX } from "@tabler/icons-react-native";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { redeemRewardInSupabase } from "../api/shopping-api";
import { useShoppingStore } from "../model/shopping-store";

export const REWARD_GIFT_CARDS = [
  { brand: "Sephora", pointsSpent: 500, giftCardValueUsd: 5 },
  { brand: "Nike", pointsSpent: 500, giftCardValueUsd: 5 },
  { brand: "H&M", pointsSpent: 500, giftCardValueUsd: 5 },
  { brand: "Nordstrom", pointsSpent: 1000, giftCardValueUsd: 10 },
] as const;

interface RewardsSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Simple Rewards & Gift Cards sheet surfaced directly from the Store tab.
 */
export function RewardsSheet({ visible, onClose }: RewardsSheetProps) {
  const rewardPoints = useShoppingStore((s) => s.rewardPoints);
  const rewardsHistory = useShoppingStore((s) => s.rewardsHistory);
  const redemptions = useShoppingStore((s) => s.redemptions);
  const [redeemingBrand, setRedeemingBrand] = useState<string | null>(null);

  const handleRedeem = async (card: (typeof REWARD_GIFT_CARDS)[number]) => {
    setRedeemingBrand(card.brand);
    try {
      const ok = await redeemRewardInSupabase({
        partnerBrand: card.brand,
        pointsSpent: card.pointsSpent,
        giftCardValueUsd: card.giftCardValueUsd,
      });
      if (ok) {
        Alert.alert(
          "Reward Requested",
          `Your $${card.giftCardValueUsd} ${card.brand} gift card (${card.pointsSpent} pts) has been requested.`,
        );
      }
    } finally {
      setRedeemingBrand(null);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.75)",
          justifyContent: "flex-end",
        }}
      >
        <View
          style={{
            maxHeight: "86%",
            backgroundColor: "#0D0E12",
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderTopWidth: 1,
            borderColor: COLORS.borderGlass,
            paddingTop: 14,
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 20,
              paddingBottom: 14,
              borderBottomWidth: 1,
              borderBottomColor: COLORS.borderHairline,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <IconCoins size={20} color={COLORS.accentMint} />
              <View>
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 17,
                    fontWeight: "800",
                  }}
                >
                  Store Rewards
                </Text>
                <Text
                  style={{
                    color: COLORS.textSecondary,
                    fontSize: 12,
                    marginTop: 1,
                  }}
                >
                  Earn +25 pts whenever you tap Buy Now
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close rewards"
              onPress={onClose}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: COLORS.bgElevated,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconX size={18} color={COLORS.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 36 }}
          >
            {/* Balance Card */}
            <View
              style={{
                backgroundColor: COLORS.glassCard,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: COLORS.borderGlass,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ gap: 4 }}>
                <Text
                  style={{
                    color: COLORS.textSecondary,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  Your Points Balance
                </Text>
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 28,
                    fontWeight: "800",
                  }}
                >
                  {rewardPoints} pts
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: "rgba(94, 207, 194, 0.14)",
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                }}
              >
                <Text
                  style={{
                    color: COLORS.accentMint,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  500 pts = $5 card
                </Text>
              </View>
            </View>

            {/* Partner Gift Cards */}
            <View style={{ gap: 10 }}>
              <Text
                style={{
                  color: COLORS.textPure,
                  fontSize: 15,
                  fontWeight: "800",
                }}
              >
                Gift Cards
              </Text>
              {REWARD_GIFT_CARDS.map((card) => {
                const canRedeem = rewardPoints >= card.pointsSpent;
                const remaining = Math.max(0, card.pointsSpent - rewardPoints);
                const busy = redeemingBrand === card.brand;
                return (
                  <View
                    key={card.brand}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      backgroundColor: COLORS.bgElevated,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: COLORS.borderHairline,
                      padding: 14,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        flex: 1,
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 12,
                          backgroundColor: COLORS.accentVioletSoft,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <IconGift size={19} color={COLORS.accentViolet} />
                      </View>
                      <View>
                        <Text
                          style={{
                            color: COLORS.textPure,
                            fontSize: 14,
                            fontWeight: "700",
                          }}
                        >
                          {card.brand} ${card.giftCardValueUsd} Card
                        </Text>
                        <Text
                          style={{
                            color: COLORS.textSecondary,
                            fontSize: 12,
                            marginTop: 1,
                          }}
                        >
                          {canRedeem
                            ? `${card.pointsSpent} pts · Ready to redeem`
                            : `${card.pointsSpent} pts · Need ${remaining} more`}
                        </Text>
                      </View>
                    </View>

                    <Pressable
                      disabled={!canRedeem || busy}
                      onPress={() => void handleRedeem(card)}
                      style={{
                        backgroundColor: canRedeem
                          ? COLORS.ctaWhite
                          : COLORS.bgSubtle,
                        borderRadius: 10,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        opacity: canRedeem ? 1 : 0.55,
                      }}
                    >
                      {busy ? (
                        <ActivityIndicator
                          size="small"
                          color={COLORS.ctaWhiteText}
                        />
                      ) : (
                        <Text
                          style={{
                            color: canRedeem
                              ? COLORS.ctaWhiteText
                              : COLORS.textSecondary,
                            fontSize: 12,
                            fontWeight: "800",
                          }}
                        >
                          Redeem
                        </Text>
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </View>

            {redemptions.length > 0 ? (
              <View style={{ gap: 8 }}>
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 14,
                    fontWeight: "800",
                  }}
                >
                  Your Redemptions ({redemptions.length})
                </Text>
                {redemptions.map((r) => (
                  <View
                    key={r.id}
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      backgroundColor: COLORS.bgElevated,
                      borderRadius: 12,
                      padding: 12,
                    }}
                  >
                    <Text
                      style={{
                        color: COLORS.textPrimary,
                        fontSize: 13,
                        fontWeight: "600",
                      }}
                    >
                      {r.partnerBrand} ${r.giftCardValueUsd}
                    </Text>
                    <Text
                      style={{
                        color: COLORS.accentMint,
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      -{r.pointsSpent} pts · {r.status}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {rewardsHistory.length > 0 ? (
              <View style={{ gap: 8 }}>
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 14,
                    fontWeight: "800",
                  }}
                >
                  Recent Activity
                </Text>
                {rewardsHistory.slice(0, 8).map((entry) => (
                  <View
                    key={entry.id}
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      backgroundColor: COLORS.bgElevated,
                      borderRadius: 12,
                      padding: 12,
                    }}
                  >
                    <Text style={{ color: COLORS.textPrimary, fontSize: 13 }}>
                      {entry.merchant}
                    </Text>
                    <Text
                      style={{
                        color: COLORS.success,
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      +{entry.points} pts
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
