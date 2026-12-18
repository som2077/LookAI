import {
  ChatHeader,
  colors,
  font,
  FONT_FAMILY,
  Loader,
  Message,
  MessageResponse,
  space,
  Tool,
  useScrollToBottom,
} from "@/components/ai-elements";
import { AddedClothCard, type AddedClothData } from "@/components/chat/cards/AddedClothCard";
import { CalendarDateCard } from "@/components/chat/cards/CalendarDateCard";
import { ClothInfoCard, type ClothInfoData } from "@/components/chat/cards/ClothInfoCard";
import { CompareCard } from "@/components/chat/cards/CompareCard";
import { InlineDatePickerCard } from "@/components/chat/cards/InlineDatePickerCard";
import { LoggedOutfitConfirmCard } from "@/components/chat/cards/LoggedOutfitConfirmCard";
import {
  OutfitSuggestionCard,
  type OutfitSuggestionOutfit,
} from "@/components/chat/cards/OutfitSuggestionCard";
import { RecentOutfitsCard } from "@/components/chat/cards/RecentOutfitsCard";
import { ShoppingResultsCard } from "@/components/chat/cards/ShoppingResultsCard";
import { TryOnResultCard, type TryOnResultData } from "@/components/chat/cards/TryOnResultCard";
import { UpcomingEventsCard } from "@/components/chat/cards/UpcomingEventsCard";
import { WeatherCard } from "@/components/chat/cards/WeatherCard";
import { CalendarSavingIndicator } from "@/components/chat/skeletons/CalendarSavingIndicator";
import { OutfitLoadingSkeleton } from "@/components/chat/skeletons/OutfitLoadingSkeleton";
import { useStyleChatHistory } from "@/features/ai-styling/model/useStyleChatHistory";
import { useChatLocation } from "@/features/chat/hooks/useChatLocation";
import {
  createOpenAIStreamingAdapter,
  type UserLocationPayload,
} from "@/features/chat/model/assistantUiAdapter";
import {
  analyzeAndUploadCloth,
  appendAgentContextBlock,
  garmentFromWardrobeItem,
  stripAgentContextBlock,
  toTryOnCategory,
  uploadChatImageToSupabase,
  type AttachedGarment,
  type AttachedPerson,
} from "@/features/chat/model/chatAttachments";
import {
  ChatEmptyState,
  QUICK_STYLE_PROMPTS,
} from "@/features/chat/ui/ChatEmptyState";
import { StyleContextSheet } from "@/features/chat/ui/StyleContextSheet";
import { formatPhiaProfileContext } from "@/features/profile/api/phia-profiling";
import { useProfileStore } from "@/features/profile/model/phia-profile-store";
import { shoppingProductSchema } from "@/features/shopping/model/thrift-schema";
import { saveClothToWardrobe } from "@/features/wardrobe/api/saveClothToWardrobe";
import { useUserWardrobeStore } from "@/features/wardrobe/model/user-wardrobe-store";
import { useWeatherStore } from "@/features/weather";
import { useAuth, useUser } from "@/shared/auth";
import { useSupabase } from "@/shared/supabase/use-supabase";
import { trackAiUsage } from "@/shared/telemetry/ai-usage";
import { AppleButton } from "@/shared/ui/AppleButton";
import { showToast } from "@/shared/ui/toast-store";
import { useUIStore } from "@/shared/ui/ui-store";
import { toLocalDateString } from "@/shared/utils/date";
import {
  ActionBarPrimitive,
  AssistantRuntimeProvider,
  AuiIf,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAssistantInstructions,
  useAssistantTool,
  useAui,
  useAuiState,
  useLocalRuntime,
  type ToolCallMessagePartProps,
} from "@assistant-ui/react-native";
import { useIsFocused } from "@react-navigation/native";
import {
  IconAlertTriangle,
  IconArrowDown,
  IconArrowUp,
  IconCheck,
  IconCopy,
  IconPlayerStopFilled,
  IconPlus,
  IconRefresh,
  IconX,
} from "@tabler/icons-react-native";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { z } from "zod";

function useKeyboardHeight() {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return keyboardHeight;
}

const CLIENT_SYSTEM_PROMPT = `You are StyleAI, the user's agentic AI fashion stylist inside the Look AI app.

LANGUAGE: Mirror the user's language. Detect the language of the user's most recent message and reply in that same language (English, Hinglish, Hindi, etc.). Never default to Hinglish. If the user writes in English, reply in English. Be brief, warm, and concrete. Use the supplied tools whenever the response includes structured data — never inline JSON. Avoid filler openers.
SCOPE: Help with the user's clothes, outfits, style, wardrobe, fashion shopping, weather for outfits, and outfit plans. Briefly redirect unrelated requests, including code and ticket booking, to fashion help.`;

export function StyleChatExperience({ isTab = false }: { isTab?: boolean }) {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const isFocused = useIsFocused();
  const router = useRouter();
  const setTabBarVisible = useUIStore((s) => s.setTabBarVisible);
  const [sessionKey, setSessionKey] = useState(0);

  useEffect(() => {
    if (!isTab) return;
    if (isFocused && keyboardHeight > 0) {
      setTabBarVisible(false);
    } else if (isFocused) {
      setTabBarVisible(true);
    }
    return () => {
      if (isTab) setTabBarVisible(true);
    };
  }, [isTab, isFocused, keyboardHeight, setTabBarVisible]);

  const handleBack = useCallback(() => {
    if (router.canGoBack && router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(root)/(tabs)" as never);
  }, [router]);

  const handleNewChat = useCallback(() => {
    useStyleChatHistory.getState().clear();
    setSessionKey((k) => k + 1);
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={styles.screenBody}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        <ChatBody
          key={sessionKey}
          isTab={isTab}
          keyboardOpen={keyboardHeight > 0}
          onBack={handleBack}
          onRefresh={handleNewChat}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

function ChatBody({
  isTab,
  keyboardOpen,
  onBack,
  onRefresh,
}: {
  isTab: boolean;
  keyboardOpen: boolean;
  onBack: () => void;
  onRefresh: () => void;
}) {
  const { getToken, session, isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const { supabase } = useSupabase();

  const wardrobeItems = useUserWardrobeStore((s) => s.items);
  const syncWardrobe = useUserWardrobeStore((s) => s.syncWithDatabase);
  const addWardrobeItemToStore = useUserWardrobeStore((s) => s.addItem);
  const profileFullBody = useProfileStore(
    (s) => s.preferences.photos["full-body"]?.[0],
  );
  const preferences = useProfileStore((s) => s.preferences);

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [contextSheetOpen, setContextSheetOpen] = useState(false);
  const [isBusyAttachment, setIsBusyAttachment] = useState(false);
  const [busyLabel, setBusyLabel] = useState("");
  const [attachedGarment, setAttachedGarment] =
    useState<AttachedGarment | null>(null);
  const [attachedPerson, setAttachedPerson] = useState<AttachedPerson | null>(
    () =>
      profileFullBody
        ? { imageUrl: profileFullBody, source: "profile" }
        : null,
  );

  const authTokenRef = useRef<string | null>(authToken);
  const attachedGarmentRef = useRef<AttachedGarment | null>(attachedGarment);
  const attachedPersonRef = useRef<AttachedPerson | null>(attachedPerson);
  const supabaseRef = useRef(supabase);
  const userIdRef = useRef(user?.id);

  useEffect(() => {
    authTokenRef.current = authToken;
  }, [authToken]);
  useEffect(() => {
    attachedGarmentRef.current = attachedGarment;
  }, [attachedGarment]);
  useEffect(() => {
    attachedPersonRef.current = attachedPerson;
  }, [attachedPerson]);
  useEffect(() => {
    supabaseRef.current = supabase;
    userIdRef.current = user?.id;
  }, [supabase, user?.id]);

  useEffect(() => {
    if (!attachedPerson && profileFullBody) {
      setAttachedPerson({ imageUrl: profileFullBody, source: "profile" });
    }
  }, [attachedPerson, profileFullBody]);

  useEffect(() => {
    if (user?.id && wardrobeItems.length === 0) {
      void syncWardrobe(user.id);
    }
  }, [user?.id, wardrobeItems.length, syncWardrobe]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!isLoaded || !isSignedIn) {
        if (!cancelled) setAuthToken(null);
        return;
      }
      try {
        const t = session?.access_token ?? (await getToken());
        if (!cancelled) setAuthToken(t ?? null);
      } catch {
        if (!cancelled) setAuthToken(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, session?.access_token, getToken]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    try {
      void useWeatherStore.getState().fetchWeather();
    } catch {
      // best-effort weather warm-up
    }
  }, [isLoaded, isSignedIn]);

  const chatLocation = useChatLocation();
  const chatLocationRef = useRef<UserLocationPayload | null>(chatLocation);
  useEffect(() => {
    chatLocationRef.current = chatLocation;
  }, [chatLocation]);

  const getAuthTokenFresh = useCallback(async () => {
    if (authTokenRef.current && authTokenRef.current !== "pending") {
      return authTokenRef.current;
    }
    try {
      const t = session?.access_token ?? (await getToken());
      if (t) authTokenRef.current = t;
      return t ?? null;
    } catch {
      return authTokenRef.current;
    }
  }, [session?.access_token, getToken]);

  const initialMessages = useMemo(
    () => useStyleChatHistory.getState().getInitialThreadMessages(),
    [],
  );

  const chatModelAdapter = useMemo(
    () =>
      createOpenAIStreamingAdapter({
        endpoint: `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/style-chat`,
        getAuthToken: getAuthTokenFresh,
        model: "gpt-4o-mini",
        stream: true,
        prepare: { turns: 8, maxMessageChars: 1700, compactToolCalls: true },
        getUserLocation: () => chatLocationRef.current,
        humanToolNames: ["show_date_picker"],
        transformLastUserText: (text) =>
          appendAgentContextBlock(
            text,
            attachedGarmentRef.current,
            attachedPersonRef.current,
          ),
        onSuccess: () => {
          void trackAiUsage("style_chat", { model: "gpt-4o-mini" });
        },
      }),
    [getAuthTokenFresh],
  );

  const runtime = useLocalRuntime(chatModelAdapter, {
    initialMessages,
    maxSteps: 4,
    unstable_humanToolNames: ["show_date_picker"],
  });

  const handleSaveOutfit = useCallback(
    async (outfit: OutfitSuggestionOutfit, occasion: string | undefined) => {
      const sb = supabaseRef.current;
      const uid = userIdRef.current;
      if (!sb || !uid) return;
      const today = toLocalDateString();
      const itemIds = (outfit.items ?? [])
        .map((i) => i.id)
        .filter((x): x is string => typeof x === "string" && x.length > 0);
      const { error } = await sb.from("logged_outfits").insert({
        user_id: uid,
        title: outfit.label,
        occasion: occasion ?? null,
        date: today,
        image_url: outfit.items?.[0]?.image_url ?? null,
        score: outfit.score ?? null,
        item_ids: itemIds.length > 0 ? itemIds : null,
      });
      if (error) throw error;
    },
    [],
  );

  const handleSaveTryOnLook = useCallback(
    async (resultUrl: string, title: string) => {
      const sb = supabaseRef.current;
      const uid = userIdRef.current;
      if (!sb || !uid) return;
      const { error } = await sb.from("logged_outfits").insert({
        user_id: uid,
        title,
        occasion: "Virtual Try-On",
        date: toLocalDateString(),
        image_url: resultUrl,
        score: null,
      });
      if (error) {
        showToast("error", "Could not save try-on look");
        throw error;
      }
      showToast("success", "Try-on look saved!");
    },
    [],
  );

  const handleSaveClothDirect = useCallback(
    async (info: {
      name: string;
      category?: string;
      color?: string;
      fabric?: string;
      brand?: string;
      fit?: string;
      occasion?: string;
      season?: string;
      image_url?: string;
    }) => {
      const sb = supabaseRef.current;
      const uid = userIdRef.current;
      if (!sb || !uid) {
        showToast("error", "Sign in to save to wardrobe");
        return null;
      }
      const res = await saveClothToWardrobe(
        sb,
        {
          success: true,
          original_url: info.image_url,
          bg_removed_url: info.image_url,
          form_fields: {
            name: info.name,
            category: info.category || "Top",
            color: info.color,
            material: info.fabric,
            brand: info.brand,
            fit: info.fit,
            occasion: info.occasion,
            season: info.season,
          },
        },
        "wardrobe",
        uid,
      );

      if (res.success && res.itemId) {
        addWardrobeItemToStore({
          id: res.itemId,
          userId: uid,
          imageUrl: info.image_url || "",
          category: (info.category as any) || "Top",
          subCategory: info.name,
          customName: info.name,
          primaryColor: info.color || "Neutral",
          secondaryColors: [],
          fabricGuess: info.fabric,
          brand: info.brand,
          fit: info.fit,
          occasion: info.occasion ? [info.occasion] : ["Casual"],
          season: info.season ? [info.season] : ["All-season"],
          wearCount: 0,
        });
        showToast("success", `${info.name} added to wardrobe`);
      } else {
        showToast("error", res.error || "Could not add cloth");
      }
      return res;
    },
    [addWardrobeItemToStore],
  );

  const handlePickCloth = useCallback(async (source: "camera" | "gallery") => {
    const sb = supabaseRef.current;
    if (!sb) return;
    try {
      if (source === "camera") {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permission needed", "Please allow camera access.");
          return;
        }
        const shot = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          aspect: [3, 4],
          quality: 0.8,
        });
        if (shot.canceled || !shot.assets[0]) return;
        setIsBusyAttachment(true);
        setBusyLabel("Analyzing cloth with AI…");
        const garment = await analyzeAndUploadCloth(
          sb,
          shot.assets[0].uri,
          "camera",
        );
        setAttachedGarment(garment);
        showToast("success", `Attached ${garment.name}`);
      } else {
        const pick = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [3, 4],
          quality: 0.8,
        });
        if (pick.canceled || !pick.assets[0]) return;
        setIsBusyAttachment(true);
        setBusyLabel("Analyzing cloth with AI…");
        const garment = await analyzeAndUploadCloth(
          sb,
          pick.assets[0].uri,
          "gallery",
        );
        setAttachedGarment(garment);
        showToast("success", `Attached ${garment.name}`);
      }
    } catch (err: any) {
      Alert.alert(
        "Could not attach cloth",
        err?.message || "Please try again.",
      );
    } finally {
      setIsBusyAttachment(false);
      setBusyLabel("");
    }
  }, []);

  const handlePickPersonPhoto = useCallback(
    async (source: "camera" | "gallery", onUploaded?: (url: string) => void) => {
      const sb = supabaseRef.current;
      if (!sb) return;
      try {
        const res =
          source === "camera"
            ? await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [3, 4],
                quality: 0.85,
              })
            : await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [3, 4],
                quality: 0.85,
              });
        if (res.canceled || !res.assets[0]) return;
        setIsBusyAttachment(true);
        setBusyLabel("Uploading your try-on photo…");
        const publicUrl = await uploadChatImageToSupabase(
          sb,
          res.assets[0].uri,
          "person",
        );
        setAttachedPerson({ imageUrl: publicUrl, source });
        showToast("success", "Try-on photo ready");
        onUploaded?.(publicUrl);
      } catch (err: any) {
        Alert.alert("Upload failed", err?.message || "Please try again.");
      } finally {
        setIsBusyAttachment(false);
        setBusyLabel("");
      }
    },
    [],
  );

  const systemInstruction = useMemo(
    () => CLIENT_SYSTEM_PROMPT + formatPhiaProfileContext(preferences),
    [preferences],
  );

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <StyleChatContent
        isTab={isTab}
        keyboardOpen={keyboardOpen}
        onBack={onBack}
        onRefresh={onRefresh}
        systemInstruction={systemInstruction}
        wardrobeItems={wardrobeItems}
        attachedGarment={attachedGarment}
        attachedPerson={attachedPerson}
        setAttachedGarment={setAttachedGarment}
        setAttachedPerson={setAttachedPerson}
        contextSheetOpen={contextSheetOpen}
        setContextSheetOpen={setContextSheetOpen}
        isBusyAttachment={isBusyAttachment}
        busyLabel={busyLabel}
        onPickCloth={handlePickCloth}
        onPickPersonPhoto={handlePickPersonPhoto}
        getAuthTokenFresh={getAuthTokenFresh}
        chatLocationRef={chatLocationRef}
        attachedGarmentRef={attachedGarmentRef}
        attachedPersonRef={attachedPersonRef}
        supabaseRef={supabaseRef}
        userIdRef={userIdRef}
        handleSaveOutfit={handleSaveOutfit}
        handleSaveTryOnLook={handleSaveTryOnLook}
        handleSaveClothDirect={handleSaveClothDirect}
      />
    </AssistantRuntimeProvider>
  );
}

interface StyleChatContentProps {
  isTab: boolean;
  keyboardOpen: boolean;
  onBack: () => void;
  onRefresh: () => void;
  systemInstruction: string;
  wardrobeItems: ReturnType<typeof useUserWardrobeStore.getState>["items"];
  attachedGarment: AttachedGarment | null;
  attachedPerson: AttachedPerson | null;
  setAttachedGarment: React.Dispatch<
    React.SetStateAction<AttachedGarment | null>
  >;
  setAttachedPerson: React.Dispatch<
    React.SetStateAction<AttachedPerson | null>
  >;
  contextSheetOpen: boolean;
  setContextSheetOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isBusyAttachment: boolean;
  busyLabel: string;
  onPickCloth: (source: "camera" | "gallery") => Promise<void>;
  onPickPersonPhoto: (
    source: "camera" | "gallery",
    onUploaded?: (url: string) => void,
  ) => Promise<void>;
  getAuthTokenFresh: () => Promise<string | null>;
  chatLocationRef: React.MutableRefObject<UserLocationPayload | null>;
  attachedGarmentRef: React.MutableRefObject<AttachedGarment | null>;
  attachedPersonRef: React.MutableRefObject<AttachedPerson | null>;
  supabaseRef: React.MutableRefObject<ReturnType<typeof useSupabase>["supabase"]>;
  userIdRef: React.MutableRefObject<string | undefined>;
  handleSaveOutfit: (
    outfit: OutfitSuggestionOutfit,
    occasion: string | undefined,
  ) => Promise<void>;
  handleSaveTryOnLook: (resultUrl: string, title: string) => Promise<void>;
  handleSaveClothDirect: (info: {
    name: string;
    category?: string;
    color?: string;
    fabric?: string;
    brand?: string;
    fit?: string;
    occasion?: string;
    season?: string;
    image_url?: string;
  }) => Promise<{ success: boolean; itemId?: string; error?: string } | null>;
}

function StyleChatContent({
  isTab,
  keyboardOpen,
  onBack,
  onRefresh,
  systemInstruction,
  wardrobeItems,
  attachedGarment,
  attachedPerson,
  setAttachedGarment,
  setAttachedPerson,
  contextSheetOpen,
  setContextSheetOpen,
  isBusyAttachment,
  busyLabel,
  onPickCloth,
  onPickPersonPhoto,
  getAuthTokenFresh,
  chatLocationRef,
  attachedGarmentRef,
  attachedPersonRef,
  supabaseRef,
  userIdRef,
  handleSaveOutfit,
  handleSaveTryOnLook,
  handleSaveClothDirect,
}: StyleChatContentProps) {
  const insets = useSafeAreaInsets();
  const aui = useAui();
  const messages = useAuiState((s) => s.thread.messages);
  const isRunning = useAuiState((s) => s.thread.isRunning);
  const { listRef, atBottom, onScroll, scrollToEnd } = useScrollToBottom();

  // Register dynamic system prompt + Style DNA via assistant-ui modelContext.
  useAssistantInstructions(systemInstruction);

  // Persist thread history whenever completed messages update.
  useEffect(() => {
    if (!isRunning && messages.length > 0) {
      useStyleChatHistory.getState().saveMessages(messages);
    }
  }, [messages, isRunning]);

  const sendUserPrompt = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim();
      const text =
        trimmed ||
        (attachedGarmentRef.current
          ? `Is ${attachedGarmentRef.current.name} ke baare me batao aur style suggest karo.`
          : "");
      if (!text) return;
      Keyboard.dismiss();
      aui.thread().append({
        role: "user",
        content: [{ type: "text", text }],
      });
    },
    [aui, attachedGarmentRef],
  );

  const sendUserPromptRef = useRef(sendUserPrompt);
  useEffect(() => {
    sendUserPromptRef.current = sendUserPrompt;
  }, [sendUserPrompt]);

  // Register all 11 StyleAI generative tools with `@assistant-ui/react-native`.
  useStyleAITools({
    getAuthTokenFresh,
    chatLocationRef,
    attachedGarmentRef,
    attachedPersonRef,
    supabaseRef,
    userIdRef,
    setAttachedGarment,
    onPickPersonPhoto,
    handleSaveOutfit,
    handleSaveTryOnLook,
    handleSaveClothDirect,
    sendUserPromptRef,
  });

  const lastMessage = messages[messages.length - 1];
  const lastError =
    lastMessage?.role === "assistant" &&
    lastMessage.status?.type === "incomplete" &&
    lastMessage.status.reason === "error"
      ? String(
          typeof lastMessage.status.error === "string"
            ? lastMessage.status.error
            : (lastMessage.status.error as any)?.message || "Request failed",
        )
      : null;

  const composerTools = useMemo(() => {
    const hasAttachments = Boolean(attachedGarment || attachedPerson);
    const chips =
      messages.length === 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={chatBodyStyles.chipRow}
        >
          {QUICK_STYLE_PROMPTS.map(({ id, label, message, Icon }) => (
            <AppleButton
              key={id}
              variant="glass"
              label={label}
              onPress={() => sendUserPrompt(message)}
              accessibilityLabel={`Send prompt: ${label}`}
              icon={<Icon size={15} color={colors.textMuted} strokeWidth={2} />}
              style={chatBodyStyles.chip}
            />
          ))}
        </ScrollView>
      ) : null;

    if (!hasAttachments && !chips) return null;

    return (
      <View style={{ gap: 8 }}>
        {hasAttachments ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={chatBodyStyles.chipRow}
          >
            {attachedGarment ? (
              <View style={chatBodyStyles.attachPill}>
                {attachedGarment.imageUrl ? (
                  <Image
                    source={{ uri: attachedGarment.imageUrl }}
                    style={chatBodyStyles.attachThumb}
                  />
                ) : null}
                <Text numberOfLines={1} style={chatBodyStyles.attachText}>
                  Cloth: {attachedGarment.name}
                </Text>
                <Pressable
                  onPress={() => setAttachedGarment(null)}
                  hitSlop={6}
                >
                  <IconX size={14} color="#8B98A5" />
                </Pressable>
              </View>
            ) : null}
            {attachedPerson ? (
              <View style={chatBodyStyles.attachPill}>
                <Image
                  source={{ uri: attachedPerson.imageUrl }}
                  style={chatBodyStyles.attachThumb}
                />
                <Text numberOfLines={1} style={chatBodyStyles.attachText}>
                  Try-On Photo
                </Text>
                <Pressable
                  onPress={() => setAttachedPerson(null)}
                  hitSlop={6}
                >
                  <IconX size={14} color="#8B98A5" />
                </Pressable>
              </View>
            ) : null}
          </ScrollView>
        ) : null}
        {chips}
      </View>
    );
  }, [
    attachedGarment,
    attachedPerson,
    messages.length,
    sendUserPrompt,
    setAttachedGarment,
    setAttachedPerson,
  ]);

  const tabBarPadding =
    isTab && !keyboardOpen
      ? 52 + Math.max(insets.bottom, 10) + 6
      : Math.max(insets.bottom, 16);
  const fabBottom = tabBarPadding + 104 + space.sm * 2;

  const ListFooter = useMemo(() => {
    if (isRunning) {
      return <Loader caption="StyleAI is thinking…" />;
    }
    if (lastError) {
      return (
        <InlineChatError
          message={lastError}
          canRetry
          onRetry={() => aui.thread().startRun({ parentId: lastMessage?.id ?? null })}
        />
      );
    }
    return null;
  }, [isRunning, lastError, aui, lastMessage?.id]);

  const emptyComponent = useMemo(
    () => <ChatEmptyState hideChips onSelectPrompt={sendUserPrompt} />,
    [sendUserPrompt],
  );

  return (
    <ThreadPrimitive.Root style={chatBodyStyles.fill}>
      <ChatHeader
        title="Style Chat"
        streaming={isRunning}
        showBack={!isTab}
        onBack={onBack}
        onRefresh={onRefresh}
      />

      <View style={chatBodyStyles.listWrap}>
        <ThreadPrimitive.MessagesFlatList
          ref={listRef}
          autoScroll
          scrollToBottomOnRunStart
          onScroll={onScroll}
          scrollEventThrottle={32}
          ListFooterComponent={ListFooter}
          ListEmptyComponent={emptyComponent}
          contentContainerStyle={[
            chatBodyStyles.listContent,
            messages.length === 0 && chatBodyStyles.emptyListContent,
          ]}
          components={{
            UserMessage: UserMessageBubble,
            AssistantMessage: AssistantMessageBubble,
          }}
        />

        {!atBottom && messages.length > 0 ? (
          <Pressable
            onPress={() => scrollToEnd(true)}
            style={({ pressed }) => [
              chatBodyStyles.scrollFab,
              { bottom: fabBottom, opacity: pressed ? 0.85 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Scroll to latest"
          >
            <IconArrowDown size={18} color={colors.text} strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>

      <ComposerPrimitive.Root
        style={[
          chatBodyStyles.inputOuter,
          { paddingBottom: keyboardOpen ? 6 : tabBarPadding },
        ]}
      >
        <View style={chatBodyStyles.composerOuter}>
          {composerTools ? (
            <View style={chatBodyStyles.composerTools}>{composerTools}</View>
          ) : null}
          <View style={chatBodyStyles.composerCard}>
            <Pressable
              onPress={() => setContextSheetOpen(true)}
              hitSlop={8}
              style={({ pressed }) => [
                chatBodyStyles.plusBtn,
                pressed && { opacity: 0.7 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Add context"
            >
              <IconPlus size={20} color="#E7E9EA" strokeWidth={2} />
            </Pressable>

            <ComposerPrimitive.Input
              placeholder="Ask about clothes, style, or try-on…"
              placeholderTextColor="#71767B"
              multiline
              maxLength={2000}
              autoCapitalize="none"
              autoCorrect={false}
              textAlignVertical="center"
              style={chatBodyStyles.composerInput}
            />

            <AuiIf condition={(s) => s.thread.isRunning}>
              <ComposerPrimitive.Cancel
                style={chatBodyStyles.sendBtn}
                accessibilityLabel="Stop generating"
              >
                <IconPlayerStopFilled size={16} color="#0F1419" />
              </ComposerPrimitive.Cancel>
            </AuiIf>
            <AuiIf condition={(s) => !s.thread.isRunning}>
              <ComposerPrimitive.Send
                style={({ pressed }) => [
                  chatBodyStyles.sendBtn,
                  pressed && { opacity: 0.82 },
                ]}
                accessibilityLabel="Send message"
              >
                <IconArrowUp size={18} color="#0F1419" strokeWidth={2.5} />
              </ComposerPrimitive.Send>
            </AuiIf>
          </View>
        </View>
      </ComposerPrimitive.Root>

      <StyleContextSheet
        visible={contextSheetOpen}
        onClose={() => setContextSheetOpen(false)}
        wardrobeItems={wardrobeItems}
        attachedGarment={attachedGarment}
        attachedPerson={attachedPerson}
        isBusy={isBusyAttachment}
        busyLabel={busyLabel}
        onPickClothCamera={() => void onPickCloth("camera")}
        onPickClothGallery={() => void onPickCloth("gallery")}
        onPickWardrobeItem={(item) => {
          const g = garmentFromWardrobeItem(item);
          setAttachedGarment(g);
          showToast("success", `Selected ${g.name}`);
        }}
        onPickPersonPhoto={(src) => void onPickPersonPhoto(src)}
        onQuickPromptAction={(prompt) => sendUserPrompt(prompt)}
      />
    </ThreadPrimitive.Root>
  );
}

function UserMessageBubble() {
  return (
    <Message from="user">
      <MessagePrimitive.Parts
        components={{
          Text: ({ text }: { text: string }) => (
            <Text style={userTextStyle}>{stripAgentContextBlock(text)}</Text>
          ),
        }}
      />
    </Message>
  );
}

function AssistantMessageBubble() {
  const isRunning = useAuiState((s) => s.message.status?.type === "running");

  return (
    <Message from="assistant">
      <MessagePrimitive.Parts
        components={{
          Text: ({ text }: { text: string }) => {
            if (!text && !isRunning) return null;
            return <MessageResponse content={text} isStreaming={isRunning} />;
          },
          Reasoning: () => null,
        }}
      />
      <AuiIf
        condition={(s) =>
          s.message.isLast &&
          s.message.status?.type === "complete" &&
          s.message.parts.some((p) => p.type === "text" && p.text.trim().length > 0)
        }
      >
        <View style={chatBodyStyles.msgActionsRow}>
          <ActionBarPrimitive.Copy
            copyToClipboard={(text) => void Clipboard.setStringAsync(text)}
            style={chatBodyStyles.msgActionBtn}
            accessibilityLabel="Copy response"
          >
            {({ isCopied }) =>
              isCopied ? (
                <IconCheck size={14} color={colors.success} strokeWidth={2.2} />
              ) : (
                <IconCopy size={14} color={colors.textMuted} strokeWidth={2} />
              )
            }
          </ActionBarPrimitive.Copy>

          <ActionBarPrimitive.Reload
            style={chatBodyStyles.msgActionBtn}
            accessibilityLabel="Regenerate response"
          >
            <IconRefresh size={14} color={colors.textMuted} strokeWidth={2} />
          </ActionBarPrimitive.Reload>
        </View>
      </AuiIf>
    </Message>
  );
}

function toToolStatus(
  part: Pick<ToolCallMessagePartProps<any, any>, "isError" | "result" | "status">,
): "running" | "completed" | "error" {
  if (part.isError) return "error";
  if (part.result === undefined && part.status?.type === "running") return "running";
  return part.result !== undefined ? "completed" : "running";
}

function useStyleAITools(deps: {
  getAuthTokenFresh: () => Promise<string | null>;
  chatLocationRef: React.MutableRefObject<UserLocationPayload | null>;
  attachedGarmentRef: React.MutableRefObject<AttachedGarment | null>;
  attachedPersonRef: React.MutableRefObject<AttachedPerson | null>;
  supabaseRef: React.MutableRefObject<ReturnType<typeof useSupabase>["supabase"]>;
  userIdRef: React.MutableRefObject<string | undefined>;
  setAttachedGarment: React.Dispatch<
    React.SetStateAction<AttachedGarment | null>
  >;
  onPickPersonPhoto: (
    source: "camera" | "gallery",
    onUploaded?: (url: string) => void,
  ) => Promise<void>;
  handleSaveOutfit: (
    outfit: OutfitSuggestionOutfit,
    occasion: string | undefined,
  ) => Promise<void>;
  handleSaveTryOnLook: (resultUrl: string, title: string) => Promise<void>;
  handleSaveClothDirect: (info: {
    name: string;
    category?: string;
    color?: string;
    fabric?: string;
    brand?: string;
    fit?: string;
    occasion?: string;
    season?: string;
    image_url?: string;
  }) => Promise<{ success: boolean; itemId?: string; error?: string } | null>;
  sendUserPromptRef: React.MutableRefObject<(text: string) => void>;
}) {
  const depsRef = useRef(deps);
  depsRef.current = deps;

  const weatherTool = useMemo(
    () => ({
      toolName: "show_weather",
      description:
        "Display the weather for a UI card. Pass locality from <user_location> as city.",
      parameters: z.object({
        city: z.string(),
        date: z.string().optional(),
        ai_tip: z.string(),
      }),
      execute: async (args: { city: string; date?: string; ai_tip: string }) => {
        const live = depsRef.current.chatLocationRef.current;
        try {
          const base = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/style-chat`;
          const params = new URLSearchParams({ action: "weather" });
          if (live) {
            params.set("lat", String(live.lat));
            params.set("lon", String(live.lon));
            if (live.locality) params.set("locality", live.locality);
          } else {
            params.set("city", args.city);
          }
          if (args.date) params.set("date", args.date);
          const token = await depsRef.current.getAuthTokenFresh();
          const res = await fetch(`${base}?${params.toString()}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (!res.ok) throw new Error(`weather ${res.status}`);
          const snap = await res.json();
          const temperature = snap.temperatureC ?? snap.temperature;
          if (typeof temperature !== "number" || !Number.isFinite(temperature)) {
            throw new Error("Weather temperature unavailable");
          }
          return {
            city: snap.city ?? live?.locality ?? args.city,
            temperature,
            condition: snap.condition ?? null,
            hourly: Array.isArray(snap.hourly) ? snap.hourly : [],
            ai_tip: args.ai_tip,
            loading: false,
          };
        } catch {
          return {
            city: live?.locality ?? args.city,
            temperature: null,
            condition: null,
            ai_tip: "",
            loading: false,
            error: true,
          };
        }
      },
      render: (part: ToolCallMessagePartProps<any, any>) => {
        const liveCity = depsRef.current.chatLocationRef.current?.locality;
        if (part.result === undefined) {
          return (
            <Tool name="show_weather" status="running" defaultOpen>
              <WeatherCard
                data={{
                  city: liveCity ?? part.args?.city ?? "Your area",
                  temperature: null,
                  condition: null,
                  ai_tip: "",
                  loading: true,
                }}
              />
            </Tool>
          );
        }
        const status = part.result?.error ? "error" : "completed";
        return (
          <Tool name="show_weather" status={status} defaultOpen input={part.args}>
            <WeatherCard data={part.result} />
          </Tool>
        );
      },
    }),
    [],
  );

  const suggestOutfitTool = useMemo(
    () => ({
      toolName: "suggest_outfit",
      description:
        "Suggest up to 2 outfit combinations from the user's wardrobe.",
      parameters: z.object({
        occasion: z.string(),
        outfits: z
          .array(
            z.object({
              label: z.string(),
              items: z.array(z.object({ id: z.string() })).min(3),
              style_note: z.string(),
              why: z.string().optional(),
              score: z.number().optional(),
            }),
          )
          .min(1)
          .max(2),
      }),
      execute: async (args: { occasion: string; outfits: any[] }) => {
        try {
          const base = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/style-chat`;
          const token = await depsRef.current.getAuthTokenFresh();
          const res = await fetch(`${base}?action=resolve-outfit`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              occasion: args.occasion,
              outfits: args.outfits,
            }),
          });
          let resolved: any = null;
          try {
            resolved = await res.json();
          } catch {
            // ignore parse fallback
          }
          if (!res.ok && !resolved) throw new Error(`resolve ${res.status}`);
          return (
            resolved ?? {
              occasion: args.occasion,
              outfits: [],
              note: "I had trouble loading your wardrobe. Please try again.",
            }
          );
        } catch {
          return {
            occasion: args.occasion,
            outfits: [],
            note: "I had trouble loading your wardrobe. Please try again.",
            _error: true,
          };
        }
      },
      render: (part: ToolCallMessagePartProps<any, any>) => {
        if (part.result === undefined) {
          return (
            <Tool name="suggest_outfit" status="running" defaultOpen>
              <OutfitLoadingSkeleton />
            </Tool>
          );
        }
        const status = part.result?._error ? "error" : "completed";
        const occasion = part.args?.occasion;
        return (
          <Tool name="suggest_outfit" status={status} defaultOpen input={part.args}>
            <OutfitSuggestionCard
              data={part.result}
              onSave={(outfit) =>
                depsRef.current.handleSaveOutfit(outfit, occasion)
              }
            />
          </Tool>
        );
      },
    }),
    [],
  );

  const virtualTryOnTool = useMemo(
    () => ({
      toolName: "virtual_try_on",
      description:
        "Generate a virtual try-on image of the user wearing a cloth/garment.",
      parameters: z.object({
        garment_name: z.string(),
        garment_image_url: z.string().optional(),
        person_image_url: z.string().optional(),
        garment_category: z.enum(["tops", "bottoms", "footwear"]).optional(),
        garment_photo_type: z.enum(["model", "flat-lay"]).optional(),
        style_note: z.string().optional(),
      }),
      execute: async (args: any): Promise<TryOnResultData> => {
        const garmentUrl =
          args.garment_image_url ||
          depsRef.current.attachedGarmentRef.current?.imageUrl;
        const personUrl =
          args.person_image_url ||
          depsRef.current.attachedPersonRef.current?.imageUrl;
        const category =
          args.garment_category ||
          toTryOnCategory(depsRef.current.attachedGarmentRef.current?.category);

        if (!garmentUrl) {
          return {
            garmentName: args.garment_name,
            error:
              "Please attach or select a cloth photo first (tap +) so I can run Virtual Try-On.",
          };
        }

        if (!personUrl) {
          return {
            garmentName: args.garment_name,
            garmentImageUrl: garmentUrl,
            needsPersonPhoto: true,
          };
        }

        try {
          const sb = depsRef.current.supabaseRef.current;
          if (!sb) throw new Error("Supabase not ready");
          const startTime = Date.now();
          const { data, error } = await sb.functions.invoke("virtual-try-on", {
            body: {
              person_image_url: personUrl,
              garment_image_url: garmentUrl,
              garment_photo_type: args.garment_photo_type || "flat-lay",
              garment_category: category,
            },
          });
          if (error) throw new Error(error.message);
          if (data?.error) throw new Error(data.error);
          if (!data?.resultUrl) throw new Error("No try-on image returned");

          void trackAiUsage("virtual_try_on", {
            status: "completed",
            duration_ms: Date.now() - startTime,
          });

          return {
            resultUrl: data.resultUrl,
            garmentName: args.garment_name,
            garmentImageUrl: garmentUrl,
            personImageUrl: personUrl,
            styleNote: args.style_note,
          };
        } catch (err: any) {
          return {
            garmentName: args.garment_name,
            error: err?.message || "Virtual try-on failed.",
          };
        }
      },
      render: (part: ToolCallMessagePartProps<any, TryOnResultData>) => {
        if (part.result === undefined) {
          return (
            <Tool name="virtual_try_on" status="running" defaultOpen>
              <OutfitLoadingSkeleton />
            </Tool>
          );
        }
        const data = part.result;
        const status = data.error ? "error" : "completed";
        return (
          <Tool name="virtual_try_on" status={status} defaultOpen input={part.args}>
            <TryOnResultCard
              data={data}
              onSaveLook={depsRef.current.handleSaveTryOnLook}
              onUploadPersonAndRetry={
                data.needsPersonPhoto
                  ? () =>
                      void depsRef.current.onPickPersonPhoto("gallery", () => {
                        depsRef.current.sendUserPromptRef.current(
                          `Mera photo upload ho gaya! Ab ${part.args?.garment_name || "cloth"} par virtual try-on karke dikhao.`,
                        );
                      })
                  : undefined
              }
              onStyleWithLook={(name) =>
                depsRef.current.sendUserPromptRef.current(
                  `${name} ke saath ek complete outfit bana do mere wardrobe se.`,
                )
              }
            />
          </Tool>
        );
      },
    }),
    [],
  );

  const addClothTool = useMemo(
    () => ({
      toolName: "add_cloth_to_wardrobe",
      description:
        "Save a new cloth item (from chat description or attached cloth photo) into the user's wardrobe.",
      parameters: z.object({
        name: z.string(),
        category: z.string(),
        sub_category: z.string().optional(),
        color: z.string().optional(),
        material: z.string().optional(),
        brand: z.string().optional(),
        fit: z.string().optional(),
        occasion: z.string().optional(),
        season: z.string().optional(),
        image_url: z.string().optional(),
      }),
      execute: async (args: any): Promise<AddedClothData> => {
        const imageUrl =
          args.image_url ||
          depsRef.current.attachedGarmentRef.current?.imageUrl ||
          "";
        const res = await depsRef.current.handleSaveClothDirect({
          name: args.name,
          category: args.category,
          color: args.color,
          fabric: args.material,
          brand: args.brand,
          fit: args.fit,
          occasion: args.occasion,
          season: args.season,
          image_url: imageUrl,
        });
        return {
          id: res?.itemId,
          name: args.name,
          category: args.category,
          color: args.color,
          material: args.material,
          brand: args.brand,
          image_url: imageUrl || undefined,
          saved: Boolean(res?.success),
          error: res?.success ? undefined : res?.error,
        };
      },
      render: (part: ToolCallMessagePartProps<any, AddedClothData>) => {
        if (part.result === undefined) {
          return (
            <Tool name="add_cloth_to_wardrobe" status="running" defaultOpen>
              <OutfitLoadingSkeleton />
            </Tool>
          );
        }
        const data = part.result;
        return (
          <Tool
            name="add_cloth_to_wardrobe"
            status={data.saved ? "completed" : "error"}
            defaultOpen
            input={part.args}
          >
            <AddedClothCard
              data={data}
              onTryOn={(d) => {
                if (d.image_url) {
                  depsRef.current.setAttachedGarment({
                    id: d.id,
                    name: d.name,
                    category: d.category,
                    color: d.color,
                    material: d.material,
                    brand: d.brand,
                    imageUrl: d.image_url,
                    source: "wardrobe",
                  });
                }
                depsRef.current.sendUserPromptRef.current(
                  `Is ${d.name} par virtual try-on karke dikhao.`,
                );
              }}
              onStyleAround={(name) =>
                depsRef.current.sendUserPromptRef.current(
                  `${name} ko use karke 2 stylish outfits suggest karo.`,
                )
              }
            />
          </Tool>
        );
      },
    }),
    [],
  );

  const showClothInfoTool = useMemo(
    () => ({
      toolName: "show_cloth_info",
      description:
        "Display structured garment information, pairing ideas, and styling tips for a cloth.",
      parameters: z.object({
        name: z.string(),
        category: z.string().optional(),
        color: z.string().optional(),
        fabric: z.string().optional(),
        fit: z.string().optional(),
        occasion: z.string().optional(),
        image_url: z.string().optional(),
        pairings: z.array(z.string()).optional(),
        tips: z.array(z.string()).optional(),
      }),
      execute: async (args: any): Promise<ClothInfoData> => ({
        ...args,
        image_url:
          args.image_url ||
          depsRef.current.attachedGarmentRef.current?.imageUrl ||
          undefined,
      }),
      render: (part: ToolCallMessagePartProps<any, ClothInfoData>) => {
        const data: ClothInfoData = part.result ?? {
          ...part.args,
          image_url:
            part.args?.image_url ||
            depsRef.current.attachedGarmentRef.current?.imageUrl ||
            undefined,
        };
        return (
          <Tool
            name="show_cloth_info"
            status={toToolStatus(part)}
            defaultOpen
            input={part.args}
          >
            <ClothInfoCard
              data={data}
              onTryOn={(d) => {
                if (d.image_url) {
                  depsRef.current.setAttachedGarment({
                    name: d.name,
                    category: d.category || "Top",
                    color: d.color,
                    material: d.fabric,
                    imageUrl: d.image_url,
                    source: "gallery",
                  });
                }
                depsRef.current.sendUserPromptRef.current(
                  `Is ${d.name} par virtual try-on karke dikhao.`,
                );
              }}
              onBuildOutfit={(name) =>
                depsRef.current.sendUserPromptRef.current(
                  `${name} ke around mere wardrobe se complete outfit banao.`,
                )
              }
              onSaveToWardrobe={(d) =>
                void depsRef.current.handleSaveClothDirect(d)
              }
            />
          </Tool>
        );
      },
    }),
    [],
  );

  // Human-in-the-loop tool: pauses run until user picks date + time via `addResult`.
  const datePickerTool = useMemo(
    () => ({
      toolName: "show_date_picker",
      type: "human" as const,
      description:
        "Show inline calendar date picker so user can select a date.",
      parameters: z.object({
        prompt_label: z.string(),
        occasion: z.string().optional(),
      }),
      render: (part: ToolCallMessagePartProps<any, any>) => {
        const resolved = part.result !== undefined;
        return (
          <Tool
            name="show_date_picker"
            status={resolved ? "completed" : "running"}
            defaultOpen
            input={part.args}
          >
            <InlineDatePickerCard
              data={part.args}
              onConfirm={(date, time) => {
                part.addResult({
                  date,
                  time,
                  occasion: part.args?.occasion || "event",
                });
              }}
            />
          </Tool>
        );
      },
    }),
    [],
  );

  const showCalendarDateTool = useMemo(
    () => ({
      toolName: "show_calendar_date",
      description: "Show confirmed event date and save to calendar.",
      parameters: z.object({
        date: z.string(),
        time: z.string().optional(),
        title: z.string(),
        month_label: z.string(),
        day_number: z.number(),
        day_label: z.string(),
      }),
      execute: async (args: any) => args,
      render: (part: ToolCallMessagePartProps<any, any>) => {
        if (part.result === undefined) {
          return (
            <Tool
              name="show_calendar_date"
              status="running"
              defaultOpen
              input={part.args}
            >
              <CalendarSavingIndicator />
            </Tool>
          );
        }
        return (
          <Tool
            name="show_calendar_date"
            status="completed"
            defaultOpen
            input={part.args}
          >
            <CalendarDateCard data={part.result} />
          </Tool>
        );
      },
    }),
    [],
  );

  const recentOutfitsTool = useMemo(
    () => ({
      toolName: "show_recent_outfits",
      description:
        "Display a horizontal scroller of the user's recently logged outfits.",
      parameters: z.object({
        limit: z.number().int().min(1).max(10).optional(),
      }),
      execute: async (args: { limit?: number }) => {
        const sb = depsRef.current.supabaseRef.current;
        const uid = depsRef.current.userIdRef.current;
        if (!sb || !uid) return { outfits: [], error: "Sign in to see your looks." };
        const { data, error } = await sb
          .from("logged_outfits")
          .select("id, title, occasion, image_url, score, created_at")
          .eq("user_id", uid)
          .order("created_at", { ascending: false })
          .limit(args.limit ?? 5);
        if (error) return { outfits: [], note: "Could not load your looks right now." };
        return {
          outfits: (data ?? []).map((row) => ({
            id: row.id,
            title: row.title ?? undefined,
            occasion: row.occasion ?? undefined,
            image_url: row.image_url ?? undefined,
            score: row.score ?? undefined,
            logged_at: row.created_at ?? undefined,
          })),
          note: (data ?? []).length === 0 ? "No logged looks yet." : undefined,
        };
      },
      render: (part: ToolCallMessagePartProps<any, any>) => (
        <Tool
          name="show_recent_outfits"
          status={toToolStatus(part)}
          defaultOpen
          input={part.args}
        >
          <RecentOutfitsCard data={part.result ?? { outfits: [] }} />
        </Tool>
      ),
    }),
    [],
  );

  const upcomingEventsTool = useMemo(
    () => ({
      toolName: "show_upcoming_events",
      description: "Show upcoming outfit events saved in LookAI, fetched from the user's account.",
      parameters: z.object({ limit: z.number().int().min(1).max(10).optional() }),
      execute: async (args: { limit?: number }) => {
        const sb = depsRef.current.supabaseRef.current;
        const uid = depsRef.current.userIdRef.current;
        if (!sb || !uid) return { events: [], error: "Sign in to see your plans." };
        const { data, error } = await sb
          .from("planned_events")
          .select("id, event_date, event_time, occasion_label, location")
          .eq("user_id", uid)
          .gte("event_date", toLocalDateString())
          .order("event_date", { ascending: true })
          .limit(args.limit ?? 5);
        if (error) return { events: [], error: "Could not load your plans right now." };
        return {
          events: (data ?? []).map((row) => ({
            id: row.id,
            date: row.event_date,
            time: row.event_time ?? null,
            title: row.occasion_label || "Outfit plan",
            location: row.location ?? null,
          })),
        };
      },
      render: (part: ToolCallMessagePartProps<any, any>) => (
        <Tool name="show_upcoming_events" status={toToolStatus(part)} defaultOpen input={part.args}>
          {part.result === undefined ? <OutfitLoadingSkeleton /> : (
            <UpcomingEventsCard
              data={part.result}
              onPlanOutfit={(event) =>
                depsRef.current.sendUserPromptRef.current(
                  `Suggest an outfit from my wardrobe for ${event.title} on ${event.date}${event.time ? ` at ${event.time}` : ""}.`,
                )
              }
            />
          )}
        </Tool>
      ),
    }),
    [],
  );

  const shoppingSearchTool = useMemo(
    () => ({
      toolName: "search_fashion_products",
      description: "Search current fashion listings and show a product card with store links. Prices are USD when available.",
      parameters: z.object({
        query: z.string().min(2).max(120),
        max_price_usd: z.number().positive().optional(),
      }),
      execute: async (args: { query: string; max_price_usd?: number }) => {
        const sb = depsRef.current.supabaseRef.current;
        const checkedAt = new Date().toISOString();
        if (!sb) return { query: args.query, items: [], checkedAt, error: "Shopping search is unavailable." };
        try {
          const { data, error } = await sb.functions.invoke("shopping-search", {
            body: { query: args.query },
          });
          if (error || !Array.isArray(data?.items)) {
            return { query: args.query, items: [], checkedAt, error: "Could not check store listings right now." };
          }
          const items = data.items
            .map((raw: unknown) => shoppingProductSchema.safeParse(raw))
            .filter((parsed: any) => parsed.success)
            .map((parsed: any) => parsed.data)
            .filter((item: any) =>
              /^https?:\/\//i.test(item.productUrl) &&
              (args.max_price_usd === undefined ||
                (typeof item.priceUsd === "number" && item.priceUsd <= args.max_price_usd)),
            )
            .sort((a: any, b: any) => (a.priceUsd ?? Infinity) - (b.priceUsd ?? Infinity))
            .slice(0, 5);
          return { query: args.query, items, checkedAt, maxPriceUsd: args.max_price_usd };
        } catch {
          return { query: args.query, items: [], checkedAt, error: "Could not check store listings right now." };
        }
      },
      render: (part: ToolCallMessagePartProps<any, any>) => (
        <Tool name="search_fashion_products" status={toToolStatus(part)} defaultOpen input={part.args}>
          {part.result === undefined ? <OutfitLoadingSkeleton /> : (
            <ShoppingResultsCard data={part.result} />
          )}
        </Tool>
      ),
    }),
    [],
  );

  const compareOutfitsTool = useMemo(
    () => ({
      toolName: "compare_outfits",
      description:
        "Compare two outfit options side-by-side and give a verdict.",
      parameters: z.object({
        left: z.object({
          title: z.string(),
          occasion: z.string().optional(),
          image_url: z.string().optional(),
          score: z.number().optional(),
          why: z.string().optional(),
        }),
        right: z.object({
          title: z.string(),
          occasion: z.string().optional(),
          image_url: z.string().optional(),
          score: z.number().optional(),
          why: z.string().optional(),
        }),
        verdict: z.string().optional(),
        winner: z.enum(["left", "right"]).optional(),
      }),
      execute: async (args: any) => args,
      render: (part: ToolCallMessagePartProps<any, any>) => (
        <Tool
          name="compare_outfits"
          status={toToolStatus(part)}
          defaultOpen
          input={part.args}
        >
          <CompareCard data={part.result ?? part.args} />
        </Tool>
      ),
    }),
    [],
  );

  const quickLogOutfitTool = useMemo(
    () => ({
      toolName: "quick_log_outfit",
      description:
        "Persist an outfit the user just described into logged_outfits and confirm.",
      parameters: z.object({
        title: z.string(),
        occasion: z.string().optional(),
        items: z
          .array(
            z.object({
              name: z.string(),
              category: z.string().optional(),
              image_url: z.string().optional(),
            }),
          )
          .optional(),
        note: z.string().optional(),
      }),
      execute: async (args: any) => {
        const sb = depsRef.current.supabaseRef.current;
        const uid = depsRef.current.userIdRef.current;
        if (!sb || !uid) return { ...args, _error: "Sign in to log an outfit." };
        try {
          const { data: inserted, error } = await sb
            .from("logged_outfits")
            .insert({
              user_id: uid,
              title: args.title,
              occasion: args.occasion ?? null,
              date: toLocalDateString(),
              image_url: null,
              score: null,
            })
            .select("id")
            .single();
          if (error || !inserted?.id) throw error || new Error("Missing saved outfit");
          return { ...args, id: inserted.id, saved_at: new Date().toISOString() };
        } catch {
          return { ...args, _error: "Could not save your outfit. Please try again." };
        }
      },
      render: (part: ToolCallMessagePartProps<any, any>) => {
        if (part.result === undefined) {
          return (
            <Tool
              name="quick_log_outfit"
              status="running"
              defaultOpen
              input={part.args}
            >
              <OutfitLoadingSkeleton />
            </Tool>
          );
        }
        return (
          <Tool name="quick_log_outfit" status={part.result._error ? "error" : "completed"} defaultOpen input={part.args}>
            {part.result._error ? (
              <Text style={{ color: "#E7E9EA", padding: 16 }}>{part.result._error}</Text>
            ) : (
              <LoggedOutfitConfirmCard data={part.result} />
            )}
          </Tool>
        );
      },
    }),
    [],
  );

  const saveOutfitToCalendarTool = useMemo(
    () => ({
      toolName: "save_outfit_to_calendar",
      description:
        "Persist the chosen outfit + date + time as a planned event.",
      parameters: z.object({
        date: z.string(),
        time: z.string().optional(),
        title: z.string(),
        occasion: z.string().optional(),
        outfit_label: z.string(),
        outfit_id: z.string().optional(),
        note: z.string().optional(),
      }),
      execute: async (args: any) => {
        let insertedId: string | undefined;
        let saveError: string | undefined;
        try {
          const sb = depsRef.current.supabaseRef.current;
          const uid = depsRef.current.userIdRef.current;
          if (!sb || !uid) throw new Error("Sign in to save an outfit plan.");
          {
            const { data: inserted, error } = await sb
              .from("planned_events")
              .insert({
                user_id: uid,
                event_date: args.date,
                event_time: args.time ?? null,
                occasion_label: args.occasion ?? args.title,
                location: null,
                weather_snapshot: null,
                suggested_outfit_id: args.outfit_id ?? null,
                status: "confirmed",
                outfit_label: args.outfit_label,
                note: args.note ?? null,
              })
              .select("id")
              .single();
            if (error || !inserted?.id) throw error || new Error("Missing saved plan");
            if (inserted?.id) insertedId = inserted.id;
          }
        } catch (error) {
          saveError = error instanceof Error ? error.message : "Could not save the outfit plan.";
        }
        const [y, m, d] = String(args.date)
          .split("-")
          .map((n: string) => parseInt(n, 10));
        const local = new Date(y || 2026, (m || 1) - 1, d || 1);
        const month_label = local.toLocaleString("en-US", { month: "long" });
        const day_number = d || local.getDate();
        const day_label = local.toLocaleString("en-US", { weekday: "short" });
        return {
          ...args,
          id: insertedId,
          _error: saveError,
          month_label,
          day_number,
          day_label,
        };
      },
      render: (part: ToolCallMessagePartProps<any, any>) => {
        if (part.result === undefined) {
          return (
            <Tool
              name="save_outfit_to_calendar"
              status="running"
              defaultOpen
              input={part.args}
            >
              <CalendarSavingIndicator />
            </Tool>
          );
        }
        return (
          <Tool
            name="save_outfit_to_calendar"
              status={part.result._error ? "error" : "completed"}
            defaultOpen
            input={part.args}
          >
            {part.result._error ? (
              <Text style={{ color: "#E7E9EA", padding: 16 }}>{part.result._error}</Text>
            ) : (
              <CalendarDateCard
                data={{
                  date: part.result.date,
                  time: part.result.time,
                  title: part.result.title,
                  month_label: part.result.month_label,
                  day_number: part.result.day_number,
                  day_label: part.result.day_label,
                  saved: true,
                }}
              />
            )}
          </Tool>
        );
      },
    }),
    [],
  );

  useAssistantTool(weatherTool);
  useAssistantTool(suggestOutfitTool);
  useAssistantTool(virtualTryOnTool);
  useAssistantTool(addClothTool);
  useAssistantTool(showClothInfoTool);
  useAssistantTool(datePickerTool);
  useAssistantTool(showCalendarDateTool);
  useAssistantTool(recentOutfitsTool);
  useAssistantTool(upcomingEventsTool);
  useAssistantTool(shoppingSearchTool);
  useAssistantTool(compareOutfitsTool);
  useAssistantTool(quickLogOutfitTool);
  useAssistantTool(saveOutfitToCalendarTool);
}

const chatBodyStyles = StyleSheet.create({
  fill: { flex: 1 },
  listWrap: { flex: 1 },
  listContent: { paddingTop: space.sm, paddingVertical: space.lg },
  emptyListContent: { flexGrow: 1 },
  inputOuter: { backgroundColor: colors.bg },
  composerOuter: {
    paddingHorizontal: space.md,
    paddingTop: space.xs,
    backgroundColor: colors.bg,
  },
  composerTools: {
    paddingBottom: space.xs + 2,
  },
  composerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#16181C",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#2F3336",
    paddingLeft: 6,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 52,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
  },
  plusBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#202327",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 4,
  },
  composerInput: {
    flex: 1,
    fontFamily: FONT_FAMILY["400"],
    fontSize: 16,
    lineHeight: 22,
    color: "#E7E9EA",
    paddingHorizontal: 8,
    paddingVertical: 6,
    maxHeight: 110,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EFF3F4",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
  },
  scrollFab: {
    position: "absolute",
    right: space.lg,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  msgActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  msgActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#16181C",
    borderWidth: 1,
    borderColor: "#2F3336",
    alignItems: "center",
    justifyContent: "center",
  },
  chipRow: {
    columnGap: 8,
    paddingHorizontal: 2,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#18191C",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  attachPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(124, 106, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(124, 106, 255, 0.42)",
  },
  attachThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  attachText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#E7E9EA",
    maxWidth: 160,
  },
});

const userTextStyle = {
  color: colors.text,
  fontSize: font.body,
  lineHeight: 22,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenBody: { flex: 1 },
});

function InlineChatError({
  message,
  canRetry,
  onRetry,
}: {
  message: string;
  canRetry?: boolean;
  onRetry?: () => void;
}) {
  const isUnknownTool = /unknown tool|tool_call/i.test(message);
  const display = isUnknownTool
    ? "The AI tried to use two tools at once. Tap retry to send your message again."
    : "Something hiccuped. Try sending your message again.";
  return (
    <View style={errorStyles.wrap}>
      <View style={errorStyles.row}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            flex: 1,
          }}
        >
          <IconAlertTriangle size={15} color="#FBBF24" strokeWidth={2} />
          <Text style={errorStyles.text}>{display}</Text>
        </View>
        {canRetry && onRetry ? (
          <TouchableOpacity
            onPress={onRetry}
            style={errorStyles.retryBtn}
            activeOpacity={0.85}
          >
            <Text style={errorStyles.retryText}>Retry</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const errorStyles = StyleSheet.create({
  wrap: {
    marginHorizontal: 16,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "rgba(245,158,11,0.14)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.35)",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  text: {
    flex: 1,
    fontSize: 12,
    color: "#FBBF24",
  },
  retryBtn: {
    backgroundColor: "#F59E0B",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  retryText: {
    color: "#0F1419",
    fontSize: 12,
    fontWeight: "700",
  },
});
