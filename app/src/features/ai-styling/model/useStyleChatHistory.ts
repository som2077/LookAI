import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ThreadMessage, ThreadMessageLike } from "@assistant-ui/react-native";
import { namespacedAsyncStorage } from "@/shared/storage/namespacedStorage";
import {
  serializeThreadMessagesForHistory,
  toInitialThreadMessages,
} from "@/features/chat/model/assistantUiAdapter";

export interface SerializedMessage {
  id?: string;
  role: "user" | "assistant" | "system" | "function" | "tool";
  content: string | any[];
  name?: string;
  createdAt?: string | Date;
}

interface StyleChatHistoryState {
  messages: SerializedMessage[];
  lastUpdated: number;
  saveMessages: (messages: readonly any[]) => void;
  getValidMessages: () => SerializedMessage[];
  getInitialThreadMessages: () => ThreadMessageLike[];
  clear: () => void;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export const useStyleChatHistory = create<StyleChatHistoryState>()(
  persist(
    (set, get) => ({
      messages: [],
      lastUpdated: 0,
      saveMessages: (rawMessages) => {
        if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
          return;
        }
        // Handle assistant-ui ThreadMessage[] (content is an array of parts)
        const hasPartArrays = rawMessages.some((m) => Array.isArray(m?.content));
        if (hasPartArrays) {
          const serialized = serializeThreadMessagesForHistory(
            rawMessages as readonly ThreadMessage[],
          );
          set({
            messages: serialized as unknown as SerializedMessage[],
            lastUpdated: Date.now(),
          });
          return;
        }

        // Legacy string-content fallback
        const serializable = rawMessages
          .filter(
            (m) =>
              m &&
              !m.$$typeof &&
              m.role !== "system" &&
              typeof m.content === "string",
          )
          .map(
            (m) =>
              ({
                role: m.role,
                content: m.content,
                name: m.name,
              }) as SerializedMessage,
          );

        set({
          messages: serializable,
          lastUpdated: Date.now(),
        });
      },
      getValidMessages: () => {
        const { messages, lastUpdated } = get();
        if (Date.now() - lastUpdated > TWENTY_FOUR_HOURS_MS) {
          return [];
        }
        return messages;
      },
      getInitialThreadMessages: () => {
        const valid = get().getValidMessages();
        return toInitialThreadMessages(valid);
      },
      clear: () => set({ messages: [], lastUpdated: 0 }),
    }),
    {
      name: "look-ai-style-chat-history",
      storage: createJSONStorage(() => namespacedAsyncStorage),
    },
  ),
);
