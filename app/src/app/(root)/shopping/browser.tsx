import {
  parseProductUrlMetadata,
  parseScrapedPagePayload,
  ShouldIBuySheet,
  WEBVIEW_PRODUCT_SCRAPER_JS,
  type ShoppingProduct,
} from "@/features/shopping";
import { COLORS } from "@/shared/theme/tokens";
import { AppGradientBackground } from "@/shared/ui/AppGradientBackground";
import {
  IconArrowLeft,
  IconChevronLeft,
  IconRefresh,
  IconSparkles,
  IconWorld,
} from "@tabler/icons-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

const STORE_SHORTCUTS = [
  { label: "Phia", url: "https://phia.com" },
  { label: "Poshmark", url: "https://poshmark.com" },
  { label: "Depop", url: "https://www.depop.com" },
  { label: "Zara", url: "https://www.zara.com" },
  { label: "Aritzia", url: "https://www.aritzia.com" },
  { label: "Nordstrom", url: "https://www.nordstrom.com" },
  { label: "Nike", url: "https://www.nike.com" },
];

export default function PhiaShoppingBrowserScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ url?: string }>();
  const initialUrl =
    params.url && /^https?:\/\//i.test(params.url)
      ? params.url
      : STORE_SHORTCUTS[0].url;

  const webViewRef = useRef<WebView>(null);
  const [activeUrl, setActiveUrl] = useState(initialUrl);
  const [currentUrl, setCurrentUrl] = useState(initialUrl);
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [loadingPage, setLoadingPage] = useState(true);
  const [canWebGoBack, setCanWebGoBack] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [inspectedProduct, setInspectedProduct] =
    useState<ShoppingProduct | null>(null);

  const navigateTo = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.includes(".")
        ? `https://${trimmed}`
        : `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`;
    setActiveUrl(normalized);
    setCurrentUrl(normalized);
    setUrlInput(normalized);
  };

  const handleInspectCurrentPage = () => {
    setExtracting(true);
    webViewRef.current?.injectJavaScript(WEBVIEW_PRODUCT_SCRAPER_JS);
    setTimeout(() => {
      setExtracting((still) => {
        if (!still) return false;
        const meta = parseProductUrlMetadata(currentUrl);
        if (meta) {
          setInspectedProduct({
            id: `web-${Date.now()}`,
            name: meta.title,
            brand: meta.brand,
            priceUsd: null,
            originalPriceUsd: null,
            imageUrl: null,
            productUrl: meta.productUrl,
            sourceDisplayName: meta.sourceDisplayName,
            isSecondhand: meta.isSecondhand,
            onSale: false,
            isBestDeal: false,
            color: null,
            sizeDisplayName: null,
            category: null,
            gender: null,
            isAuthenticated: null,
          });
        }
        return false;
      });
    }, 1500);
  };

  const handleWebViewMessage = (event: WebViewMessageEvent) => {
    const parsed = parseScrapedPagePayload(event.nativeEvent.data);
    setExtracting(false);
    if (parsed) {
      setInspectedProduct(parsed);
      return;
    }
    const meta = parseProductUrlMetadata(currentUrl);
    if (meta) {
      setInspectedProduct({
        id: `web-${Date.now()}`,
        name: meta.title,
        brand: meta.brand,
        priceUsd: null,
        originalPriceUsd: null,
        imageUrl: null,
        productUrl: meta.productUrl,
        sourceDisplayName: meta.sourceDisplayName,
        isSecondhand: meta.isSecondhand,
        onSale: false,
        isBestDeal: false,
        color: null,
        sizeDisplayName: null,
        category: null,
        gender: null,
        isAuthenticated: null,
      });
    }
  };

  return (
    <AppGradientBackground>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1 }}>
        {/* Top URL Bar */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.borderHairline,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close browser"
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace("/(root)/(tabs)/shop" as never)
            }
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: COLORS.bgElevated,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <IconArrowLeft size={18} color={COLORS.textPrimary} />
          </Pressable>

          {canWebGoBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous webpage"
              onPress={() => webViewRef.current?.goBack()}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: COLORS.bgElevated,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconChevronLeft size={18} color={COLORS.textPrimary} />
            </Pressable>
          ) : null}

          <View
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: COLORS.bgElevated,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: COLORS.borderHairline,
              paddingHorizontal: 10,
              height: 38,
            }}
          >
            <IconWorld size={15} color={COLORS.textSecondary} />
            <TextInput
              value={urlInput}
              onChangeText={setUrlInput}
              onSubmitEditing={() => navigateTo(urlInput)}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              placeholder="Browse any brand or paste product URL..."
              placeholderTextColor={COLORS.textMuted}
              style={{
                flex: 1,
                color: COLORS.textPure,
                fontSize: 13,
              }}
            />
          </View>

          <Pressable
            onPress={() => webViewRef.current?.reload()}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: COLORS.bgElevated,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {loadingPage ? (
              <ActivityIndicator size="small" color={COLORS.accentViolet} />
            ) : (
              <IconRefresh size={17} color={COLORS.textPrimary} />
            )}
          </Pressable>
        </View>

        {/* Store Quick-Jump Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 42 }}
          contentContainerStyle={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            gap: 8,
            alignItems: "center",
          }}
        >
          {STORE_SHORTCUTS.map((store) => {
            const active = currentUrl.toLowerCase().includes(store.label.toLowerCase());
            return (
              <Pressable
                key={store.label}
                onPress={() => navigateTo(store.url)}
                style={{
                  backgroundColor: active
                    ? COLORS.accentVioletSoft
                    : COLORS.bgElevated,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: active
                    ? COLORS.accentViolet
                    : COLORS.borderHairline,
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                }}
              >
                <Text
                  style={{
                    color: active ? COLORS.textPure : COLORS.textSecondary,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  {store.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Embedded Store WebView */}
        <View style={{ flex: 1 }}>
          <WebView
            ref={webViewRef}
            source={{ uri: activeUrl }}
            onNavigationStateChange={(nav) => {
              if (nav.url) {
                setCurrentUrl(nav.url);
                setUrlInput(nav.url);
              }
              setCanWebGoBack(Boolean(nav.canGoBack));
              setLoadingPage(Boolean(nav.loading));
            }}
            onMessage={handleWebViewMessage}
            javaScriptEnabled
            domStorageEnabled
            allowsBackForwardNavigationGestures
            style={{ flex: 1, backgroundColor: COLORS.bgCanvas }}
          />

          {/* Floating Phia Overlay Pill */}
          <Pressable
            onPress={handleInspectCurrentPage}
            disabled={extracting}
            style={{
              position: "absolute",
              bottom: 22,
              alignSelf: "center",
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              backgroundColor: COLORS.accentViolet,
              borderRadius: 999,
              paddingHorizontal: 20,
              paddingVertical: 13,
              shadowColor: "#000",
              shadowOpacity: 0.45,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 6 },
              elevation: 8,
            }}
          >
            {extracting ? (
              <ActivityIndicator size="small" color={COLORS.textPure} />
            ) : (
              <IconSparkles size={18} color={COLORS.textPure} />
            )}
            <Text
              style={{
                color: COLORS.textPure,
                fontSize: 14,
                fontWeight: "800",
              }}
            >
              {extracting ? "Reading Page..." : "Check Price & Deals"}
            </Text>
          </Pressable>
        </View>

        <ShouldIBuySheet
          visible={Boolean(inspectedProduct)}
          product={inspectedProduct}
          onClose={() => setInspectedProduct(null)}
          onTryOn={(prod) => {
            setInspectedProduct(null);
            if (prod.imageUrl) {
              router.push({
                pathname: "/(root)/(ai-features)/outfit",
                params: {
                  garmentUri: prod.imageUrl,
                  productTitle: prod.name,
                  productBrand: prod.brand,
                  productPrice: prod.priceUsd !== null ? String(prod.priceUsd) : "",
                  productUrl: prod.productUrl,
                },
              } as never);
            }
          }}
          onSelectAlternative={(alt) => setInspectedProduct(alt)}
        />
      </SafeAreaView>
    </AppGradientBackground>
  );
}
