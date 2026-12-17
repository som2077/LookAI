import { COLORS } from "@/shared/theme/tokens";
import {
  IconBell,
  IconBookmark,
  IconBookmarkFilled,
  IconCheck,
  IconCopy,
  IconExternalLink,
  IconHanger,
  IconSparkles,
  IconTag,
  IconX,
} from "@tabler/icons-react-native";
import * as Clipboard from "expo-clipboard";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  analyzeShouldIBuy,
  buildComparedStoreOffers,
  deleteSavedProductFromSupabase,
  moveSavedProductCollectionInSupabase,
  recordShopRewardToSupabase,
  searchShoppingProducts,
  syncSavedProductToSupabase,
  type ComparedStoreOffer,
} from "../api/shopping-api";
import { useShoppingStore } from "../model/shopping-store";
import type { ShoppingProduct, ShouldIBuyVerdict } from "../model/thrift-schema";

interface ShouldIBuySheetProps {
  visible: boolean;
  product: ShoppingProduct | null;
  onClose: () => void;
  onTryOn?: (product: ShoppingProduct) => void;
  onSelectAlternative?: (product: ShoppingProduct) => void;
}

const VERDICT_COLORS: Record<
  ShouldIBuyVerdict["verdict"],
  { bg: string; border: string; text: string; label: string }
> = {
  steal: {
    bg: COLORS.successBg,
    border: COLORS.success,
    text: COLORS.success,
    label: "Great Deal",
  },
  fair: {
    bg: COLORS.accentBlueSoft,
    border: COLORS.accentBlue,
    text: COLORS.accentBlue,
    label: "Fair Price",
  },
  typical: {
    bg: COLORS.glassSubtle,
    border: COLORS.borderGlass,
    text: COLORS.textPrimary,
    label: "Typical Price",
  },
  overpriced: {
    bg: COLORS.warnBg,
    border: COLORS.warn,
    text: COLORS.warn,
    label: "Above Resale",
  },
};

export function ShouldIBuySheet({
  visible,
  product,
  onClose,
  onTryOn,
  onSelectAlternative,
}: ShouldIBuySheetProps) {
  const [loading, setLoading] = useState(false);
  const [verdict, setVerdict] = useState<ShouldIBuyVerdict | null>(null);
  const [comparedOffers, setComparedOffers] = useState<ComparedStoreOffer[]>([]);
  const [alternatives, setAlternatives] = useState<ShoppingProduct[]>([]);
  const [targetPriceText, setTargetPriceText] = useState("");
  const [alertSaved, setAlertSaved] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const isSaved = useShoppingStore((s) =>
    product ? s.isSaved(product.id) : false,
  );
  const savedEntry = useShoppingStore((s) =>
    product ? s.savedProducts.find((p) => p.id === product.id) : undefined,
  );
  const collections = useShoppingStore((s) => s.collections);
  const saveProduct = useShoppingStore((s) => s.saveProduct);
  const removeSavedProduct = useShoppingStore((s) => s.removeSavedProduct);
  const moveToCollection = useShoppingStore((s) => s.moveToCollection);
  const setTargetPrice = useShoppingStore((s) => s.setTargetPrice);
  const recordViewed = useShoppingStore((s) => s.recordViewed);

  useEffect(() => {
    if (!visible || !product) return;
    let active = true;
    recordViewed(product);
    setAlertSaved(false);
    setTargetPriceText(
      product.priceUsd ? String(Math.round(product.priceUsd * 0.8)) : "",
    );

    const comparisonQuery =
      product.name && product.name.trim().length > 2
        ? `${product.brand ?? ""} ${product.name}`.trim()
        : `${product.brand ?? ""} ${product.category ?? ""}`.trim();

    const run = async () => {
      setLoading(true);
      try {
        const matches = await searchShoppingProducts({
          query: comparisonQuery,
          imageUrl: product.imageUrl ?? undefined,
          sortBy: "price-asc",
        });
        if (!active) return;
        const offers = buildComparedStoreOffers(product, matches.items);
        setComparedOffers(offers);
        setAlternatives(
          matches.items.filter((m) => m.id !== product.id).slice(0, 8),
        );

        const v = await analyzeShouldIBuy({
          title: product.name,
          brand: product.brand,
          priceUsd: product.priceUsd,
          originalPriceUsd: product.originalPriceUsd,
          productUrl: product.productUrl,
          category: product.category,
          color: product.color,
          isSecondhand: product.isSecondhand,
          comparedOffers: offers.map((o) => ({
            store: o.store,
            priceUsd: o.priceUsd,
            isSecondhand: o.isSecondhand,
          })),
        });
        if (!active) return;
        setVerdict(v);
      } finally {
        if (active) setLoading(false);
      }
    };

    void run();
    return () => {
      active = false;
    };
  }, [visible, product, recordViewed]);

  if (!product) return null;

  const badge = verdict ? VERDICT_COLORS[verdict.verdict] : null;

  const handleToggleSave = () => {
    if (isSaved) {
      removeSavedProduct(product.id);
      void deleteSavedProductFromSupabase(product.id);
      return;
    }
    const targetNum = Number.parseFloat(targetPriceText);
    const saved = {
      ...product,
      savedAt: new Date().toISOString(),
      collectionId: "wishlist",
      targetPriceUsd: Number.isFinite(targetNum) ? targetNum : null,
      lastCheckedPriceUsd: product.priceUsd,
      verdict: verdict ?? undefined,
    };
    saveProduct(product, {
      collectionId: "wishlist",
      targetPriceUsd: saved.targetPriceUsd,
      verdict: verdict ?? undefined,
    });
    void syncSavedProductToSupabase(saved);
  };

  const handleSaveAlert = () => {
    const targetNum = Number.parseFloat(targetPriceText);
    if (!Number.isFinite(targetNum) || targetNum <= 0) return;
    saveProduct(product, {
      collectionId: "wishlist",
      targetPriceUsd: targetNum,
      verdict: verdict ?? undefined,
    });
    setTargetPrice(product.id, targetNum);
    setAlertSaved(true);
    void syncSavedProductToSupabase({
      ...product,
      savedAt: new Date().toISOString(),
      collectionId: "wishlist",
      targetPriceUsd: targetNum,
      lastCheckedPriceUsd: product.priceUsd,
      verdict: verdict ?? undefined,
    });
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
            maxHeight: "88%",
            backgroundColor: "#111216",
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderTopWidth: 1,
            borderColor: COLORS.borderGlass,
            paddingTop: 14,
          }}
        >
          {/* Top Handle + Actions */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 20,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: COLORS.borderHairline,
            }}
          >
            <Text
              style={{
                color: COLORS.textPure,
                fontSize: 16,
                fontWeight: "800",
              }}
            >
              Price &amp; Deal Check
            </Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable
                onPress={handleToggleSave}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: COLORS.bgElevated,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isSaved ? (
                  <IconBookmarkFilled size={18} color={COLORS.accentViolet} />
                ) : (
                  <IconBookmark size={18} color={COLORS.textPrimary} />
                )}
              </Pressable>
              <Pressable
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
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 36 }}
          >
            {/* Product Summary */}
            <View style={{ flexDirection: "row", gap: 14 }}>
              {product.imageUrl ? (
                <Image
                  source={{ uri: product.imageUrl }}
                  style={{
                    width: 86,
                    height: 98,
                    borderRadius: 14,
                    backgroundColor: COLORS.bgElevated,
                  }}
                />
              ) : null}
              <View style={{ flex: 1, justifyContent: "center", gap: 4 }}>
                <Text
                  style={{
                    color: COLORS.textSecondary,
                    fontSize: 12,
                    fontWeight: "700",
                    textTransform: "uppercase",
                  }}
                >
                  {product.brand} · {product.sourceDisplayName}
                </Text>
                <Text
                  numberOfLines={2}
                  style={{
                    color: COLORS.textPure,
                    fontSize: 17,
                    fontWeight: "700",
                  }}
                >
                  {product.name}
                </Text>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <Text
                    style={{
                      color: COLORS.textPure,
                      fontSize: 19,
                      fontWeight: "800",
                    }}
                  >
                    {product.priceUsd !== null ? `$${product.priceUsd}` : "Check store"}
                  </Text>
                  {product.originalPriceUsd &&
                  product.priceUsd &&
                  product.originalPriceUsd > product.priceUsd ? (
                    <Text
                      style={{
                        color: COLORS.textMuted,
                        fontSize: 13,
                        textDecorationLine: "line-through",
                      }}
                    >
                      ${product.originalPriceUsd}
                    </Text>
                  ) : null}
                  {product.isSecondhand ? (
                    <View
                      style={{
                        backgroundColor: COLORS.successBg,
                        borderRadius: 999,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                      }}
                    >
                      <Text
                        style={{
                          color: COLORS.success,
                          fontSize: 11,
                          fontWeight: "700",
                        }}
                      >
                        Secondhand
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Primary CTAs */}
            {(() => {
              const bestOffer = comparedOffers[0] ?? null;
              const buyUrl = bestOffer?.productUrl || product.productUrl;
              const buyMerchant =
                bestOffer?.store || product.sourceDisplayName || product.brand || "Store";
              const buyLabel = bestOffer
                ? `Buy Best ($${Math.round(bestOffer.priceUsd)})`
                : "Buy Now";
              return (
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Pressable
                    onPress={() => {
                      void recordShopRewardToSupabase({
                        merchant: buyMerchant,
                        points: 25,
                        externalProductId: bestOffer?.id || product.id,
                      });
                      void WebBrowser.openBrowserAsync(buyUrl);
                    }}
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      backgroundColor: COLORS.ctaWhite,
                      borderRadius: 14,
                      paddingVertical: 13,
                    }}
                  >
                    <IconExternalLink size={16} color={COLORS.ctaWhiteText} />
                    <Text
                      style={{
                        color: COLORS.ctaWhiteText,
                        fontSize: 14,
                        fontWeight: "800",
                      }}
                    >
                      {buyLabel}
                    </Text>
                  </Pressable>

                  {onTryOn ? (
                    <Pressable
                      onPress={() => onTryOn(product)}
                      style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        backgroundColor: COLORS.accentViolet,
                        borderRadius: 14,
                        paddingVertical: 13,
                      }}
                    >
                      <IconSparkles size={16} color={COLORS.textPure} />
                      <Text
                        style={{
                          color: COLORS.textPure,
                          fontSize: 14,
                          fontWeight: "800",
                        }}
                      >
                        Try On
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })()}

            {/* Price Fairness & Resale Card */}
            {loading ? (
              <View
                style={{
                  backgroundColor: COLORS.bgElevated,
                  borderRadius: 16,
                  padding: 20,
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <ActivityIndicator color={COLORS.accentViolet} />
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                  Comparing new & secondhand prices...
                </Text>
              </View>
            ) : verdict && badge ? (
              <View
                style={{
                  backgroundColor: COLORS.bgElevated,
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: COLORS.borderHairline,
                  gap: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <View
                    style={{
                      backgroundColor: badge.bg,
                      borderColor: badge.border,
                      borderWidth: 1,
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text
                      style={{
                        color: badge.text,
                        fontSize: 11,
                        fontWeight: "800",
                      }}
                    >
                      {badge.label}
                    </Text>
                  </View>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                    Resale value:{" "}
                    <Text style={{ color: COLORS.textPrimary, fontWeight: "700" }}>
                      {verdict.resaleRetention.toUpperCase()}
                    </Text>
                  </Text>
                </View>

                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 16,
                    fontWeight: "700",
                  }}
                >
                  {verdict.headline}
                </Text>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
                  {verdict.summary}
                </Text>

                {/* Price Band Bar */}
                <View style={{ gap: 6, marginTop: 4 }}>
                  <View
                    style={{
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: COLORS.bgSubtle,
                      overflow: "hidden",
                      flexDirection: "row",
                    }}
                  >
                    <View
                      style={{
                        width: "45%",
                        backgroundColor: COLORS.success,
                      }}
                    />
                    <View
                      style={{
                        width: "35%",
                        backgroundColor: COLORS.accentBlue,
                      }}
                    />
                    <View
                      style={{
                        width: "20%",
                        backgroundColor: COLORS.warn,
                      }}
                    />
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text style={{ color: COLORS.success, fontSize: 11 }}>
                      ${verdict.resaleMinUsd} secondhand
                    </Text>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>
                      ${verdict.estimatedNewUsd} new
                    </Text>
                  </View>
                </View>

                {/* Wardrobe Compatibility */}
                <View
                  style={{
                    flexDirection: "row",
                    gap: 8,
                    alignItems: "center",
                    backgroundColor: COLORS.glassSubtle,
                    borderRadius: 12,
                    padding: 10,
                    marginTop: 4,
                  }}
                >
                  <IconHanger size={16} color={COLORS.accentMint} />
                  <Text
                    style={{
                      color: COLORS.textPrimary,
                      fontSize: 12,
                      flex: 1,
                    }}
                  >
                    {verdict.wardrobeInsight}
                  </Text>
                </View>

                {/* Coupons Found (Copy Code UI) */}
                {verdict.coupons && verdict.coupons.length > 0 ? (
                  <View
                    style={{
                      backgroundColor: COLORS.accentVioletSoft,
                      borderRadius: 12,
                      padding: 10,
                      gap: 8,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <IconTag size={15} color={COLORS.accentViolet} />
                      <Text
                        style={{
                          color: COLORS.textPure,
                          fontSize: 12,
                          fontWeight: "800",
                        }}
                      >
                        {verdict.coupons.length} Coupon
                        {verdict.coupons.length > 1 ? "s" : ""} Found
                      </Text>
                    </View>
                    {verdict.coupons.map((coupon) => {
                      const isCopied = copiedCode === coupon.code;
                      return (
                        <Pressable
                          key={coupon.code}
                          onPress={() => {
                            void Clipboard.setStringAsync(coupon.code);
                            setCopiedCode(coupon.code);
                            setTimeout(() => {
                              setCopiedCode((prev) =>
                                prev === coupon.code ? null : prev,
                              );
                            }, 2000);
                          }}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            backgroundColor: COLORS.glassSubtle,
                            borderRadius: 10,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            gap: 8,
                          }}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                color: COLORS.textPure,
                                fontSize: 12,
                                fontWeight: "700",
                              }}
                            >
                              {coupon.discountLabel} · {coupon.code}
                            </Text>
                            {coupon.description ? (
                              <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>
                                {coupon.description}
                              </Text>
                            ) : null}
                          </View>
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 4,
                              backgroundColor: isCopied
                                ? COLORS.successBg
                                : COLORS.bgElevated,
                              borderRadius: 8,
                              paddingHorizontal: 8,
                              paddingVertical: 5,
                            }}
                          >
                            {isCopied ? (
                              <IconCheck size={13} color={COLORS.success} />
                            ) : (
                              <IconCopy size={13} color={COLORS.accentViolet} />
                            )}
                            <Text
                              style={{
                                color: isCopied ? COLORS.success : COLORS.textPrimary,
                                fontSize: 11,
                                fontWeight: "700",
                              }}
                            >
                              {isCopied ? "Copied" : "Copy"}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : verdict.couponHint ? (
                  <View
                    style={{
                      flexDirection: "row",
                      gap: 8,
                      alignItems: "center",
                      backgroundColor: COLORS.accentVioletSoft,
                      borderRadius: 12,
                      padding: 10,
                    }}
                  >
                    <IconTag size={16} color={COLORS.accentViolet} />
                    <Text
                      style={{
                        color: COLORS.textPrimary,
                        fontSize: 12,
                        flex: 1,
                      }}
                    >
                      {verdict.couponHint}
                    </Text>
                  </View>
                ) : null}

                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                  {verdict.recommendation}
                </Text>
              </View>
            ) : null}

            {/* Multi-Site Live Price Comparison */}
            {comparedOffers.length > 0 ? (
              <View
                style={{
                  backgroundColor: COLORS.bgElevated,
                  borderRadius: 16,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: COLORS.borderHairline,
                  gap: 10,
                }}
              >
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 14,
                    fontWeight: "800",
                  }}
                >
                  Compare Prices Across Stores
                </Text>
                {comparedOffers.map((offer) => (
                  <View
                    key={`${offer.id}-${offer.store}-${offer.priceUsd}`}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      padding: 10,
                      borderRadius: 12,
                      backgroundColor: offer.isBestPrice
                        ? "rgba(0, 186, 124, 0.10)"
                        : COLORS.bgSubtle,
                      borderWidth: 1,
                      borderColor: offer.isBestPrice
                        ? COLORS.success
                        : COLORS.borderHairline,
                    }}
                  >
                    <View style={{ flex: 1, gap: 3 }}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          flexWrap: "wrap",
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            color: COLORS.textPure,
                            fontSize: 13,
                            fontWeight: "700",
                          }}
                        >
                          {offer.store}
                        </Text>
                        {offer.isBestPrice ? (
                          <View
                            style={{
                              backgroundColor: COLORS.success,
                              borderRadius: 999,
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                            }}
                          >
                            <Text
                              style={{
                                color: "#000000",
                                fontSize: 10,
                                fontWeight: "800",
                              }}
                            >
                              AI Best Price
                            </Text>
                          </View>
                        ) : null}
                        <Text
                          style={{
                            color: offer.isSecondhand
                              ? COLORS.accentMint
                              : COLORS.textSecondary,
                            fontSize: 11,
                            fontWeight: "600",
                          }}
                        >
                          {offer.isSecondhand ? "Secondhand" : "New"}
                        </Text>
                      </View>
                      <Text
                        numberOfLines={1}
                        style={{ color: COLORS.textSecondary, fontSize: 11.5 }}
                      >
                        {offer.name}
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end", gap: 4 }}>
                      <Text
                        style={{
                          color: COLORS.textPure,
                          fontSize: 15,
                          fontWeight: "800",
                        }}
                      >
                        ${Math.round(offer.priceUsd)}
                      </Text>
                      {offer.savingsUsd > 0 ? (
                        <Text
                          style={{
                            color: COLORS.success,
                            fontSize: 10.5,
                            fontWeight: "700",
                          }}
                        >
                          Save ${offer.savingsUsd}
                        </Text>
                      ) : null}
                    </View>

                    <Pressable
                      onPress={() => {
                        void recordShopRewardToSupabase({
                          merchant: offer.store,
                          points: 25,
                          externalProductId: offer.id,
                        });
                        void WebBrowser.openBrowserAsync(offer.productUrl);
                      }}
                      style={{
                        backgroundColor: offer.isBestPrice
                          ? COLORS.ctaWhite
                          : COLORS.bgElevated,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: offer.isBestPrice
                          ? COLORS.ctaWhite
                          : COLORS.borderGlass,
                        paddingHorizontal: 11,
                        paddingVertical: 7,
                      }}
                    >
                      <Text
                        style={{
                          color: offer.isBestPrice
                            ? COLORS.ctaWhiteText
                            : COLORS.textPrimary,
                          fontSize: 12,
                          fontWeight: "800",
                        }}
                      >
                        Buy
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Price-Drop Alert Setter (1-tap presets + custom $) */}
            <View
              style={{
                backgroundColor: COLORS.bgElevated,
                borderRadius: 16,
                padding: 14,
                borderWidth: 1,
                borderColor: COLORS.borderHairline,
                gap: 10,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <IconBell size={16} color={COLORS.accentBlue} />
                  <Text
                    style={{
                      color: COLORS.textPrimary,
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    Price Drop Alert
                  </Text>
                </View>
                {savedEntry?.targetPriceUsd ? (
                  <Text
                    style={{
                      color: COLORS.accentMint,
                      fontSize: 11.5,
                      fontWeight: "700",
                    }}
                  >
                    Active @ ${savedEntry.targetPriceUsd}
                  </Text>
                ) : null}
              </View>

              {typeof product.priceUsd === "number" && product.priceUsd > 0 ? (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {[10, 20, 30].map((pct) => {
                    const presetPrice = Math.max(
                      1,
                      Math.round(product.priceUsd! * (1 - pct / 100)),
                    );
                    const isActive = Number(targetPriceText) === presetPrice;
                    return (
                      <Pressable
                        key={pct}
                        onPress={() => {
                          setTargetPriceText(String(presetPrice));
                          saveProduct(product, {
                            collectionId: savedEntry?.collectionId ?? "wishlist",
                            targetPriceUsd: presetPrice,
                            verdict: verdict ?? undefined,
                          });
                          setTargetPrice(product.id, presetPrice);
                          setAlertSaved(true);
                          void syncSavedProductToSupabase({
                            ...product,
                            savedAt: savedEntry?.savedAt ?? new Date().toISOString(),
                            collectionId: savedEntry?.collectionId ?? "wishlist",
                            targetPriceUsd: presetPrice,
                            lastCheckedPriceUsd: product.priceUsd,
                            verdict: verdict ?? undefined,
                          });
                        }}
                        style={{
                          flex: 1,
                          paddingVertical: 8,
                          borderRadius: 10,
                          alignItems: "center",
                          backgroundColor: isActive
                            ? COLORS.accentBlueSoft
                            : COLORS.bgSubtle,
                          borderWidth: 1,
                          borderColor: isActive
                            ? COLORS.accentBlue
                            : COLORS.borderHairline,
                        }}
                      >
                        <Text
                          style={{
                            color: isActive ? COLORS.accentBlue : COLORS.textPrimary,
                            fontSize: 12,
                            fontWeight: "700",
                          }}
                        >
                          -{pct}% (${presetPrice})
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                <TextInput
                  value={targetPriceText}
                  onChangeText={(v) => {
                    setTargetPriceText(v);
                    setAlertSaved(false);
                  }}
                  keyboardType="numeric"
                  placeholder="Custom target $ (e.g. 95)"
                  placeholderTextColor={COLORS.textMuted}
                  style={{
                    flex: 1,
                    backgroundColor: COLORS.bgSubtle,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: COLORS.borderHairline,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    color: COLORS.textPure,
                    fontSize: 14,
                  }}
                />
                <Pressable
                  onPress={handleSaveAlert}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    backgroundColor: alertSaved
                      ? COLORS.success
                      : COLORS.accentBlue,
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                  }}
                >
                  {alertSaved ? (
                    <IconCheck size={15} color={COLORS.textPure} />
                  ) : null}
                  <Text
                    style={{
                      color: COLORS.textPure,
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    {alertSaved ? "Alert Set" : "Notify Me"}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Save to List */}
            <View
              style={{
                backgroundColor: COLORS.bgElevated,
                borderRadius: 16,
                padding: 14,
                borderWidth: 1,
                borderColor: COLORS.borderHairline,
                gap: 10,
              }}
            >
              <Text
                style={{
                  color: COLORS.textPrimary,
                  fontSize: 13,
                  fontWeight: "700",
                }}
              >
                Save to List
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {collections.map((col) => {
                  const active = savedEntry?.collectionId === col.id;
                  return (
                    <Pressable
                      key={col.id}
                      onPress={() => {
                        if (!savedEntry) {
                          const targetNum = Number.parseFloat(targetPriceText);
                          const nextTarget = Number.isFinite(targetNum) ? targetNum : null;
                          saveProduct(product, {
                            collectionId: col.id,
                            targetPriceUsd: nextTarget,
                            verdict: verdict ?? undefined,
                          });
                          void syncSavedProductToSupabase({
                            ...product,
                            savedAt: new Date().toISOString(),
                            collectionId: col.id,
                            targetPriceUsd: nextTarget,
                            lastCheckedPriceUsd: product.priceUsd,
                            verdict: verdict ?? undefined,
                          });
                        } else {
                          moveToCollection(product.id, col.id);
                          void moveSavedProductCollectionInSupabase(product.id, col.id);
                        }
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 999,
                        borderWidth: 1,
                        backgroundColor: active
                          ? COLORS.accentVioletSoft
                          : COLORS.bgSubtle,
                        borderColor: active
                          ? COLORS.accentViolet
                          : COLORS.borderHairline,
                      }}
                    >
                      <Text
                        style={{
                          color: active ? COLORS.accentViolet : COLORS.textPrimary,
                          fontSize: 12,
                          fontWeight: "700",
                        }}
                      >
                        {col.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Visual & Secondhand Matches */}
            {alternatives.length > 0 ? (
              <View style={{ gap: 10 }}>
                <Text
                  style={{
                    color: COLORS.textPure,
                    fontSize: 15,
                    fontWeight: "700",
                  }}
                >
                  Similar & Secondhand Matches
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10 }}
                >
                  {alternatives.map((alt) => (
                    <Pressable
                      key={alt.id}
                      onPress={() => onSelectAlternative?.(alt)}
                      style={{
                        width: 142,
                        backgroundColor: COLORS.bgElevated,
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: COLORS.borderHairline,
                        overflow: "hidden",
                      }}
                    >
                      {alt.imageUrl ? (
                        <Image
                          source={{ uri: alt.imageUrl }}
                          style={{ width: "100%", height: 130 }}
                        />
                      ) : null}
                      <View style={{ padding: 10, gap: 2 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: COLORS.textSecondary,
                            fontSize: 10,
                            fontWeight: "700",
                          }}
                        >
                          {alt.brand}
                          {alt.isSecondhand ? " · Resale" : ""}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{
                            color: COLORS.textPrimary,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {alt.name}
                        </Text>
                        <Text
                          style={{
                            color: COLORS.textPure,
                            fontSize: 13,
                            fontWeight: "800",
                            marginTop: 2,
                          }}
                        >
                          {alt.priceUsd !== null ? `$${alt.priceUsd}` : "View"}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
