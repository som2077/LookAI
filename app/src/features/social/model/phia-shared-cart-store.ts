import { getSupabaseGlobalUserId, supabase } from "@/shared/supabase/client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type SharedCartItem = {
  id: string;
  name: string;
  brand: string;
  imageUrl: string;
  linkUrl: string;
};

export type SharedComment = {
  id: string;
  user: string;
  text: string;
  time: string;
  likes: number;
  source: "main" | "friend";
};

export type SharedVotes = {
  cop: number;
  drop: number;
};

export type SharedCartData = {
  items: SharedCartItem[];
  votes: Record<string, SharedVotes>;
  comments: Record<string, SharedComment[]>;
};

type SharedCartStore = {
  carts: Record<string, SharedCartData>;
  publishCart: (cartId: string, items: SharedCartItem[]) => void;
  getCart: (cartId: string) => SharedCartData | null;
  hydrateCartFeedback: (cartId: string, itemId: string) => Promise<void>;
  addVote: (cartId: string, itemId: string, type: "cop" | "drop") => void;
  addComment: (cartId: string, itemId: string, comment: SharedComment) => void;
};

export const useSharedCartStore = create<SharedCartStore>()(
  persist(
    (set, get) => ({
      carts: {},

      publishCart: (cartId, items) =>
        set((state) => ({
          carts: {
            ...state.carts,
            [cartId]: {
              items,
              votes: Object.fromEntries(
                items.map((i) => [
                  i.id,
                  state.carts[cartId]?.votes[i.id] ?? { cop: 0, drop: 0 },
                ]),
              ),
              comments: Object.fromEntries(
                items.map((i) => [
                  i.id,
                  state.carts[cartId]?.comments[i.id] ?? [],
                ]),
              ),
            },
          },
        })),

      getCart: (cartId) => get().carts[cartId] ?? null,

      hydrateCartFeedback: async (cartId, itemId) => {
        try {
          const { data, error } = await supabase
            .from("shared_cart_feedback")
            .select("*")
            .eq("cart_id", cartId)
            .eq("item_id", itemId)
            .order("created_at", { ascending: true });

          if (error || !Array.isArray(data) || data.length === 0) return;

          let cop = 0;
          let drop = 0;
          const comments: SharedComment[] = [];

          for (const row of data) {
            if (row.vote === "cop") cop++;
            if (row.vote === "drop") drop++;
            if (row.comment_text) {
              comments.push({
                id: String(row.id),
                user: String(row.author_name || "LookAI User"),
                text: String(row.comment_text),
                time: "synced",
                likes: 0,
                source: "friend",
              });
            }
          }

          set((state) => {
            const cart = state.carts[cartId] ?? {
              items: [],
              votes: {},
              comments: {},
            };
            return {
              carts: {
                ...state.carts,
                [cartId]: {
                  ...cart,
                  votes: { ...cart.votes, [itemId]: { cop, drop } },
                  comments: { ...cart.comments, [itemId]: comments },
                },
              },
            };
          });
        } catch {
          // non-fatal
        }
      },

      addVote: (cartId, itemId, type) => {
        set((state) => {
          const cart = state.carts[cartId];
          if (!cart) return state;
          const current = cart.votes[itemId] ?? { cop: 0, drop: 0 };
          return {
            carts: {
              ...state.carts,
              [cartId]: {
                ...cart,
                votes: {
                  ...cart.votes,
                  [itemId]: {
                    ...current,
                    [type]: current[type] + 1,
                  },
                },
              },
            },
          };
        });
        const userId = getSupabaseGlobalUserId();
        if (userId) {
          void Promise.resolve(
            supabase.from("shared_cart_feedback").insert({
              cart_id: cartId,
              item_id: itemId,
              user_id: userId,
              vote: type,
            }),
          ).catch(() => {});
        }
      },

      addComment: (cartId, itemId, comment) => {
        set((state) => {
          const cart = state.carts[cartId];
          if (!cart) return state;
          return {
            carts: {
              ...state.carts,
              [cartId]: {
                ...cart,
                comments: {
                  ...cart.comments,
                  [itemId]: [...(cart.comments[itemId] ?? []), comment],
                },
              },
            },
          };
        });
        const userId = getSupabaseGlobalUserId();
        if (userId) {
          void Promise.resolve(
            supabase.from("shared_cart_feedback").insert({
              cart_id: cartId,
              item_id: itemId,
              user_id: userId,
              author_name: comment.user,
              comment_text: comment.text,
            }),
          ).catch(() => {});
        }
      },
    }),
    {
      name: "phia-shared-carts",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
