// ─── Shopping — Public API ────────────────────────────────────────────────────
// Import from this file when consuming shopping from outside the feature.
// Do NOT import directly from internal subfolders.

export { identifyThriftItem } from "./api/identify-thrift";
export {
  importReceiptItemsToWardrobe,
  parseOrderReceipt,
  parsedReceiptItemSchema,
  parsedReceiptSchema,
  syncGmailOrders,
  type ParsedReceiptItem,
  type ParsedReceiptResult,
} from "./api/receipt-import";
export {
  analyzeShouldIBuy,
  buildComparedStoreOffers,
  checkPriceDropsForUser,
  deleteCollectionFromSupabase,
  deleteSavedProductFromSupabase,
  filterAndSortProducts,
  hydrateRewardsFromSupabase,
  hydrateShoppingFromSupabase,
  moveSavedProductCollectionInSupabase,
  parseScrapedPagePayload,
  recordShopRewardToSupabase,
  redeemRewardInSupabase,
  resolveProductFromUrl,
  searchShoppingProducts,
  syncCollectionToSupabase,
  syncSavedProductToSupabase,
  WEBVIEW_PRODUCT_SCRAPER_JS,
  type ComparedStoreOffer,
  type ShoppingSearchFilters,
} from "./api/shopping-api";
export {
  buildPhiaQueryString,
  buildPhiaSearchUrl,
  getPhiaCatalogProducts,
  isSecondhandSource,
  looksLikeProductUrl,
  normalizeProductUrl,
  parseProductUrlMetadata,
} from "./lib/phia-search";
export { useShoppingStore } from "./model/shopping-store";
export {
  confidenceLevelSchema,
  couponItemSchema,
  identificationResponseSchema,
  shoppingProductSchema,
  shouldIBuyVerdictSchema,
  type ConfidenceLevel,
  type CouponItem,
  type IdentificationResponse,
  type IdentificationResult,
  type RewardEntry,
  type RewardRedemption,
  type SavedShoppingProduct,
  type ShoppingCollection,
  type ShoppingProduct,
  type ShouldIBuyVerdict,
} from "./model/thrift-schema";
export { useThriftIdentification } from "./model/useThriftIdentification";
export { ReceiptImportModal } from "./ui/ReceiptImportModal";
export { RewardsSheet, REWARD_GIFT_CARDS } from "./ui/RewardsSheet";
export { SavedWishlistSheet } from "./ui/SavedWishlistSheet";
export { ShouldIBuySheet } from "./ui/ShouldIBuySheet";
export { StoreProductCard } from "./ui/StoreProductCard";
export { ThriftResultsSheet } from "./ui/ThriftResultsSheet";
