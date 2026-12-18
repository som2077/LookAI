import {
  namespacedAsyncStorage,
  registerStoreRehydration,
  registerStoreReset,
} from "@/shared/storage/namespacedStorage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  IdentificationResult,
  RewardEntry,
  RewardRedemption,
  SavedShoppingProduct,
  ShoppingCollection,
  ShoppingProduct,
  ShouldIBuyVerdict,
} from "../model/thrift-schema";

const DEFAULT_COLLECTIONS: ShoppingCollection[] = [
  {
    id: "wishlist",
    name: "Wishlist",
    description: "Items you are watching for deals & drops",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "thrift-finds",
    name: "Thrift Finds",
    description: "Scanned in-store & secondhand comparisons",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

interface ShoppingState {
  collections: ShoppingCollection[];
  savedProducts: SavedShoppingProduct[];
  recentlyViewed: ShoppingProduct[];
  lastThriftCapture: IdentificationResult | null;
  rewardPoints: number;
  rewardsHistory: RewardEntry[];
  redemptions: RewardRedemption[];
  lastAutoPriceCheckAt: number;

  saveProduct: (
    product: ShoppingProduct,
    options?: {
      collectionId?: string;
      targetPriceUsd?: number | null;
      verdict?: ShouldIBuyVerdict;
    },
  ) => void;
  removeSavedProduct: (productId: string) => void;
  isSaved: (productId: string) => boolean;
  setTargetPrice: (productId: string, targetPriceUsd: number | null) => void;
  updateSavedProductPrice: (productId: string, priceUsd: number) => void;
  moveToCollection: (productId: string, collectionId: string) => void;
  createCollection: (name: string, description?: string) => ShoppingCollection;
  replaceCollectionId: (oldId: string, newId: string) => void;
  deleteCollection: (collectionId: string) => void;
  recordViewed: (product: ShoppingProduct) => void;
  setLastThriftCapture: (capture: IdentificationResult | null) => void;
  hydrateFromSupabase: (
    collections: ShoppingCollection[],
    savedProducts: SavedShoppingProduct[],
  ) => void;
  earnRewardPoints: (merchant: string, points: number) => void;
  redeemRewardPoints: (
    partnerBrand: string,
    pointsSpent: number,
    giftCardValueUsd: number,
  ) => boolean;
  setLastAutoPriceCheckAt: (ts: number) => void;
  getPriceDropAlerts: () => SavedShoppingProduct[];
  clearAll: () => void;
}

export const useShoppingStore = create<ShoppingState>()(
  persist(
    (set, get) => ({
      collections: DEFAULT_COLLECTIONS,
      savedProducts: [],
      recentlyViewed: [],
      lastThriftCapture: null,
      rewardPoints: 0,
      rewardsHistory: [],
      redemptions: [],
      lastAutoPriceCheckAt: 0,

      saveProduct: (product, options) => {
        const existing = get().savedProducts.find((p) => p.id === product.id);
        const collectionId =
          options?.collectionId ?? existing?.collectionId ?? "wishlist";
        const entry: SavedShoppingProduct = {
          ...product,
          savedAt: existing?.savedAt ?? new Date().toISOString(),
          collectionId,
          targetPriceUsd:
            options?.targetPriceUsd !== undefined
              ? options.targetPriceUsd
              : existing?.targetPriceUsd ?? null,
          lastCheckedPriceUsd: product.priceUsd ?? existing?.lastCheckedPriceUsd ?? null,
          verdict: options?.verdict ?? existing?.verdict,
        };
        set({
          savedProducts: [
            entry,
            ...get().savedProducts.filter((p) => p.id !== product.id),
          ],
        });
      },

      removeSavedProduct: (productId) => {
        set({
          savedProducts: get().savedProducts.filter((p) => p.id !== productId),
        });
      },

      isSaved: (productId) => get().savedProducts.some((p) => p.id === productId),

      setTargetPrice: (productId, targetPriceUsd) => {
        set({
          savedProducts: get().savedProducts.map((p) =>
            p.id === productId ? { ...p, targetPriceUsd } : p,
          ),
        });
      },

      updateSavedProductPrice: (productId, priceUsd) => {
        if (!Number.isFinite(priceUsd) || priceUsd <= 0) return;
        set({
          savedProducts: get().savedProducts.map((p) =>
            p.id === productId
              ? { ...p, priceUsd, lastCheckedPriceUsd: priceUsd }
              : p,
          ),
        });
      },

      moveToCollection: (productId, collectionId) => {
        set({
          savedProducts: get().savedProducts.map((p) =>
            p.id === productId ? { ...p, collectionId } : p,
          ),
        });
      },

      createCollection: (name, description) => {
        const trimmed = name.trim();
        const existing = get().collections.find(
          (c) => c.name.toLowerCase() === trimmed.toLowerCase(),
        );
        if (existing) return existing;

        const created: ShoppingCollection = {
          id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed || "New Collection",
          description,
          createdAt: new Date().toISOString(),
        };
        set({ collections: [...get().collections, created] });
        return created;
      },

      replaceCollectionId: (oldId, newId) => {
        if (oldId === newId) return;
        set({
          collections: get().collections.map((c) =>
            c.id === oldId ? { ...c, id: newId } : c,
          ),
          savedProducts: get().savedProducts.map((p) =>
            p.collectionId === oldId ? { ...p, collectionId: newId } : p,
          ),
        });
      },

      deleteCollection: (collectionId) => {
        if (collectionId === "wishlist" || collectionId === "thrift-finds") return;
        set({
          collections: get().collections.filter((c) => c.id !== collectionId),
          savedProducts: get().savedProducts.map((p) =>
            p.collectionId === collectionId ? { ...p, collectionId: "wishlist" } : p,
          ),
        });
      },

      recordViewed: (product) => {
        set({
          recentlyViewed: [
            product,
            ...get().recentlyViewed.filter((p) => p.id !== product.id),
          ].slice(0, 20),
        });
      },

      setLastThriftCapture: (capture) => set({ lastThriftCapture: capture }),

      hydrateFromSupabase: (remoteCollections, remoteSaved) => {
        const mergedCols = [...DEFAULT_COLLECTIONS];
        const colIds = new Set(mergedCols.map((c) => c.id));
        for (const rc of remoteCollections) {
          if (!colIds.has(rc.id)) {
            colIds.add(rc.id);
            mergedCols.push(rc);
          }
        }
        for (const lc of get().collections) {
          if (!colIds.has(lc.id)) {
            colIds.add(lc.id);
            mergedCols.push(lc);
          }
        }

        const byId = new Map<string, SavedShoppingProduct>();
        for (const lp of get().savedProducts) {
          byId.set(lp.id, lp);
        }
        for (const rp of remoteSaved) {
          byId.set(rp.id, rp);
        }

        set({
          collections: mergedCols,
          savedProducts: Array.from(byId.values()).sort(
            (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime(),
          ),
        });
      },

      setLastAutoPriceCheckAt: (ts) => set({ lastAutoPriceCheckAt: ts }),

      earnRewardPoints: (merchant, points) => {
        if (points <= 0) return;
        const entry: RewardEntry = {
          id: `rew-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          merchant,
          points,
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        set({
          rewardPoints: get().rewardPoints + points,
          rewardsHistory: [entry, ...get().rewardsHistory].slice(0, 50),
        });
      },

      redeemRewardPoints: (partnerBrand, pointsSpent, giftCardValueUsd) => {
        if (pointsSpent <= 0 || get().rewardPoints < pointsSpent) return false;
        const redemption: RewardRedemption = {
          id: `red-${Date.now()}`,
          partnerBrand,
          pointsSpent,
          giftCardValueUsd,
          status: "requested",
          createdAt: new Date().toISOString(),
        };
        set({
          rewardPoints: get().rewardPoints - pointsSpent,
          redemptions: [redemption, ...get().redemptions],
        });
        return true;
      },

      getPriceDropAlerts: () =>
        get().savedProducts.filter(
          (p) =>
            p.targetPriceUsd !== null &&
            p.priceUsd !== null &&
            p.priceUsd <= p.targetPriceUsd,
        ),

      clearAll: () =>
        set({
          collections: DEFAULT_COLLECTIONS,
          savedProducts: [],
          recentlyViewed: [],
          lastThriftCapture: null,
          rewardPoints: 0,
          rewardsHistory: [],
          redemptions: [],
          lastAutoPriceCheckAt: 0,
        }),
    }),
    {
      name: "lookai-shopping-v1",
      storage: createJSONStorage(() => namespacedAsyncStorage),
    },
  ),
);

registerStoreRehydration(() => useShoppingStore.persist.rehydrate());
registerStoreReset(() => useShoppingStore.getState().clearAll());
