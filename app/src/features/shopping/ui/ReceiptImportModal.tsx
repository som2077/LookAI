import { COLORS } from "@/shared/theme/tokens";
import {
  IconCheck,
  IconMail,
  IconPhoto,
  IconReceipt,
  IconSparkles,
  IconX,
} from "@tabler/icons-react-native";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  importReceiptItemsToWardrobe,
  parseOrderReceipt,
  syncGmailOrders,
  type ParsedReceiptItem,
} from "../api/receipt-import";

interface ReceiptImportModalProps {
  visible: boolean;
  onClose: () => void;
  onImported?: (count: number) => void;
}

export function ReceiptImportModal({
  visible,
  onClose,
  onImported,
}: ReceiptImportModalProps) {
  const [receiptText, setReceiptText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [merchant, setMerchant] = useState<string | null>(null);
  const [items, setItems] = useState<ParsedReceiptItem[]>([]);
  const [selected, setSelected] = useState<Record<number, boolean>>({});

  const resetState = () => {
    setReceiptText("");
    setMerchant(null);
    setItems([]);
    setSelected({});
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const applyResult = (res: { merchant: string | null; items: ParsedReceiptItem[] }) => {
    setMerchant(res.merchant);
    setItems(res.items);
    const nextSel: Record<number, boolean> = {};
    res.items.forEach((_, idx) => {
      nextSel[idx] = true;
    });
    setSelected(nextSel);
  };

  const handlePickScreenshot = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.85,
    });
    if (picked.canceled || !picked.assets?.length) return;

    setParsing(true);
    try {
      const res = await parseOrderReceipt({ imageUri: picked.assets[0].uri });
      applyResult(res);
    } catch (err) {
      Alert.alert(
        "Import Error",
        err instanceof Error ? err.message : "Could not read receipt screenshot.",
      );
    } finally {
      setParsing(false);
    }
  };

  const handleParseText = async () => {
    if (!receiptText.trim()) return;
    setParsing(true);
    try {
      const res = await parseOrderReceipt({ receiptText });
      applyResult(res);
    } catch (err) {
      Alert.alert(
        "Parse Error",
        err instanceof Error ? err.message : "Could not parse order text.",
      );
    } finally {
      setParsing(false);
    }
  };

  const handleGmailSync = async () => {
    setParsing(true);
    try {
      const res = await syncGmailOrders();
      applyResult(res);
      if (res.items.length === 0) {
        Alert.alert(
          "No Apparel Orders Found",
          "Gmail scan finished, but no recent clothing order items were extracted.",
        );
      }
    } catch (err) {
      Alert.alert(
        "Gmail Auto-Sync",
        err instanceof Error ? err.message : "Could not sync orders from Gmail.",
      );
    } finally {
      setParsing(false);
    }
  };

  const handleImportSelected = async () => {
    const chosen = items.filter((_, i) => selected[i]);
    if (chosen.length === 0) return;

    setImporting(true);
    try {
      const count = await importReceiptItemsToWardrobe(chosen, merchant);
      onImported?.(count);
      handleClose();
    } finally {
      setImporting(false);
    }
  };

  const selectedCount = items.filter((_, i) => selected[i]).length;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.78)",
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
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <IconReceipt size={20} color={COLORS.accentMint} />
              <Text style={{ color: COLORS.textPure, fontSize: 16, fontWeight: "800" }}>
                Auto-Import Order to Closet
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: COLORS.bgElevated,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconX size={18} color={COLORS.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 36 }}
          >
            <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>
              Upload an order confirmation screenshot or paste your email receipt to
              auto-add purchased items to your LookAI wardrobe.
            </Text>

            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable
                onPress={handlePickScreenshot}
                disabled={parsing}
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
                <IconPhoto size={17} color={COLORS.textPure} />
                <Text style={{ color: COLORS.textPure, fontSize: 13, fontWeight: "700" }}>
                  Screenshot
                </Text>
              </Pressable>

              <Pressable
                onPress={handleGmailSync}
                disabled={parsing}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  backgroundColor: COLORS.accentBlueSoft,
                  borderWidth: 1,
                  borderColor: COLORS.accentBlue,
                  borderRadius: 14,
                  paddingVertical: 13,
                }}
              >
                <IconMail size={17} color={COLORS.accentBlue} />
                <Text style={{ color: COLORS.accentBlue, fontSize: 13, fontWeight: "700" }}>
                  Sync Gmail
                </Text>
              </Pressable>
            </View>

            <TextInput
              value={receiptText}
              onChangeText={setReceiptText}
              multiline
              numberOfLines={4}
              placeholder="Or paste order email text (e.g. Levi's 501 Original Jeans - Blue $77)..."
              placeholderTextColor={COLORS.textMuted}
              style={{
                minHeight: 96,
                backgroundColor: COLORS.bgElevated,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: COLORS.borderHairline,
                padding: 12,
                color: COLORS.textPure,
                fontSize: 13,
                textAlignVertical: "top",
              }}
            />

            <Pressable
              onPress={handleParseText}
              disabled={parsing || !receiptText.trim()}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                backgroundColor: COLORS.bgElevated,
                borderWidth: 1,
                borderColor: COLORS.borderGlass,
                borderRadius: 14,
                paddingVertical: 12,
                opacity: receiptText.trim() ? 1 : 0.5,
              }}
            >
              {parsing ? (
                <ActivityIndicator size="small" color={COLORS.accentMint} />
              ) : (
                <IconSparkles size={16} color={COLORS.accentMint} />
              )}
              <Text style={{ color: COLORS.textPrimary, fontSize: 13, fontWeight: "700" }}>
                {parsing ? "Extracting items..." : "Extract Items from Text"}
              </Text>
            </Pressable>

            {items.length > 0 ? (
              <View style={{ gap: 10, marginTop: 4 }}>
                <Text style={{ color: COLORS.textPure, fontSize: 14, fontWeight: "700" }}>
                  Found {items.length} item(s){merchant ? ` from ${merchant}` : ""}
                </Text>
                {items.map((item, idx) => {
                  const checked = Boolean(selected[idx]);
                  return (
                    <Pressable
                      key={`${item.name}-${idx}`}
                      onPress={() =>
                        setSelected((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        backgroundColor: COLORS.bgElevated,
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: checked
                          ? COLORS.accentMint
                          : COLORS.borderHairline,
                        padding: 12,
                      }}
                    >
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 8,
                          backgroundColor: checked
                            ? COLORS.accentMint
                            : COLORS.bgSubtle,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {checked ? <IconCheck size={14} color="#000" /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: COLORS.textPure, fontWeight: "700", fontSize: 14 }}>
                          {item.name}
                        </Text>
                        <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                          {item.brand} · {item.category} · {item.color}
                          {item.priceUsd ? ` · $${item.priceUsd}` : ""}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}

                <Pressable
                  onPress={handleImportSelected}
                  disabled={importing || selectedCount === 0}
                  style={{
                    backgroundColor: COLORS.ctaWhite,
                    borderRadius: 14,
                    paddingVertical: 14,
                    alignItems: "center",
                    marginTop: 4,
                  }}
                >
                  <Text
                    style={{
                      color: COLORS.ctaWhiteText,
                      fontSize: 14,
                      fontWeight: "800",
                    }}
                  >
                    {importing
                      ? "Adding to Wardrobe..."
                      : `Add ${selectedCount} Item(s) to Wardrobe`}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
