import { z } from "zod";

export const confidenceLevelSchema = z.enum(["high", "medium", "low", "none"]);

export const identificationResponseSchema = z.object({
  identified: z.boolean(),
  category: z.string(),
  subcategory: z.string(),
  color: z.string(),
  pattern: z.string(),
  material: z.string().nullable(),
  style: z.string(),
  brand: z.string(),
  productName: z.string().nullable(),
  confidence: z.object({
    brand: confidenceLevelSchema,
    material: confidenceLevelSchema,
  }),
  reasoning: z.string(),
});

export type ConfidenceLevel = z.infer<typeof confidenceLevelSchema>;
export type IdentificationResponse = z.infer<typeof identificationResponseSchema>;

export interface IdentificationResult extends IdentificationResponse {
  timestamp: number;
  imageUri?: string;
}

export const shoppingProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  brand: z.string(),
  priceUsd: z.number().nullable(),
  originalPriceUsd: z.number().nullable(),
  imageUrl: z.string().nullable(),
  productUrl: z.string(),
  sourceDisplayName: z.string(),
  isSecondhand: z.boolean(),
  onSale: z.boolean().default(false),
  isBestDeal: z.boolean().default(false),
  color: z.string().nullable().default(null),
  sizeDisplayName: z.string().nullable().default(null),
  category: z.string().nullable().default(null),
  gender: z.string().nullable().default(null),
  isAuthenticated: z.boolean().nullable().default(null),
});

export type ShoppingProduct = z.infer<typeof shoppingProductSchema>;

export const couponItemSchema = z.object({
  code: z.string(),
  discountLabel: z.string(),
  description: z.string().default(""),
});

export type CouponItem = z.infer<typeof couponItemSchema>;

export const shouldIBuyVerdictSchema = z.object({
  verdict: z.enum(["steal", "fair", "typical", "overpriced"]),
  headline: z.string(),
  summary: z.string(),
  estimatedNewUsd: z.number(),
  resaleMinUsd: z.number(),
  resaleMaxUsd: z.number(),
  resaleRetention: z.enum(["high", "medium", "low"]),
  couponHint: z.string().nullable(),
  coupons: z.array(couponItemSchema).default([]),
  wardrobeInsight: z.string(),
  recommendation: z.string(),
});

export type ShouldIBuyVerdict = z.infer<typeof shouldIBuyVerdictSchema>;

export interface RewardEntry {
  id: string;
  merchant: string;
  points: number;
  status: "pending" | "confirmed" | "redeemed";
  createdAt: string;
}

export interface RewardRedemption {
  id: string;
  partnerBrand: string;
  pointsSpent: number;
  giftCardValueUsd: number;
  status: string;
  createdAt: string;
}

export interface SavedShoppingProduct extends ShoppingProduct {
  savedAt: string;
  collectionId: string;
  targetPriceUsd: number | null;
  lastCheckedPriceUsd: number | null;
  verdict?: ShouldIBuyVerdict;
}

export interface ShoppingCollection {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}
