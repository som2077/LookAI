import {
  analyzeShouldIBuy,
  buildComparedStoreOffers,
  buildPhiaSearchUrl,
  checkPriceDropsForUser,
  filterAndSortProducts,
  getPhiaCatalogProducts,
  identificationResponseSchema,
  looksLikeProductUrl,
  normalizeProductUrl,
  parseOrderReceipt,
  parseProductUrlMetadata,
  parseScrapedPagePayload,
  resolveProductFromUrl,
  useShoppingStore,
} from "../index";

jest.mock("expo-notifications", () => ({
  getPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue("notif-1"),
}));

jest.mock("@/shared/supabase/client", () => ({
  getSupabaseGlobalUserId: jest.fn(() => null),
  supabase: {
    functions: {
      invoke: jest.fn().mockRejectedValue(new Error("offline test")),
    },
    from: jest.fn(() => ({
      upsert: jest.fn().mockResolvedValue({ data: null, error: null }),
    })),
  },
}));

describe("Phia Shopping & Thrift features", () => {
  beforeEach(() => {
    useShoppingStore.getState().clearAll();
  });

  it("builds Phia search URL in exact brand-subcategory-product-color-material order", () => {
    const url = buildPhiaSearchUrl({
      brand: "Levi's",
      subcategory: "Jeans",
      productName: "501 Original",
      color: "Blue",
      material: "Denim",
    });
    expect(url).toBe(
      "https://phia.com/search/Levi's%20Jeans%20501%20Original%20Blue%20Denim",
    );
  });

  it("filters out null, empty, and Unknown fields when building Phia search URL", () => {
    const url = buildPhiaSearchUrl({
      brand: "Unknown",
      subcategory: "Sneakers",
      productName: null,
      color: "White",
      material: "",
    });
    expect(url).toBe("https://phia.com/search/Sneakers%20White");

    const empty = buildPhiaSearchUrl({
      brand: "Unknown",
      subcategory: "",
      productName: null,
      color: "n/a",
      material: null,
    });
    expect(empty).toBeNull();
  });

  it("validates thrift identification payloads with Zod", () => {
    const parsed = identificationResponseSchema.parse({
      identified: true,
      category: "Pants",
      subcategory: "Jeans",
      color: "Blue",
      pattern: "Solid",
      material: "Denim",
      style: "Casual",
      brand: "Levi's",
      productName: "501 Original",
      confidence: { brand: "high", material: "high" },
      reasoning: "Visible red tab and button fly.",
    });
    expect(parsed.brand).toBe("Levi's");
    expect(parsed.confidence.brand).toBe("high");
  });

  it("parses retail and Phia product URLs into metadata", () => {
    const phiaUrl =
      "https://phia.com/products/jamie-haller-lennon-boots?brand=Jamie%20Haller&product_name=Lennon%20Boots&sourceDisplayName=eBay&link=https%3A%2F%2Fwww.ebay.com%2Fitm%2F920109";
    const meta = parseProductUrlMetadata(phiaUrl);
    expect(meta).not.toBeNull();
    expect(meta?.brand).toBe("Jamie Haller");
    expect(meta?.title).toBe("Lennon Boots");
    expect(meta?.isSecondhand).toBe(true);
    expect(meta?.productUrl).toBe("https://www.ebay.com/itm/920109");
  });

  it("normalizes Phia catalog and supports condition & query filtering", () => {
    const catalog = getPhiaCatalogProducts();
    expect(catalog.length).toBeGreaterThan(20);

    const adidas = filterAndSortProducts(catalog, {
      query: "Samba",
    });
    expect(adidas.length).toBeGreaterThan(0);
    expect(adidas[0].name.toLowerCase()).toContain("samba");
  });

  it("manages saved collections and price-drop alerts", () => {
    const store = useShoppingStore.getState();
    const col = store.createCollection("Fall Thrift");
    expect(col.name).toBe("Fall Thrift");

    store.saveProduct(
      {
        id: "prod-1",
        name: "501 Jeans",
        brand: "Levi's",
        priceUsd: 65,
        originalPriceUsd: 110,
        imageUrl: null,
        productUrl: "https://phia.com/search/levis",
        sourceDisplayName: "eBay",
        isSecondhand: true,
        onSale: true,
        isBestDeal: true,
        color: "Blue",
        sizeDisplayName: "M",
        category: "Clothing",
        gender: null,
        isAuthenticated: null,
      },
      { collectionId: col.id, targetPriceUsd: 70 },
    );

    expect(useShoppingStore.getState().isSaved("prod-1")).toBe(true);
    const drops = useShoppingStore.getState().getPriceDropAlerts();
    expect(drops).toHaveLength(1);
    expect(drops[0].id).toBe("prod-1");
  });

  it("computes Should I Buy verdict with fallback valuation", async () => {
    const verdict = await analyzeShouldIBuy({
      title: "Chino Cap",
      brand: "Polo Ralph Lauren",
      priceUsd: 50,
      originalPriceUsd: 80,
      isSecondhand: true,
      category: "Accessories",
      color: "Blue",
    });

    expect(verdict.verdict).toBe("steal");
    expect(verdict.resaleMinUsd).toBeGreaterThan(0);
    expect(verdict.resaleRetention).toBe("high");
  });

  it("extracts apparel items from pasted order receipt text", async () => {
    const receipt = await parseOrderReceipt({
      receiptText: [
        "Order #12345",
        "Levi's 501 Original Jeans $77.00",
        "Vintage Leather Jacket $140.00",
        "Shipping $0.00",
      ].join("\n"),
    });

    expect(receipt.items.length).toBe(2);
    expect(receipt.items[0].category).toBe("Bottom");
    expect(receipt.items[0].priceUsd).toBe(77);
    expect(receipt.items[1].category).toBe("Outerwear");
  });

  it("detects local price drops when target price is met", async () => {
    useShoppingStore.getState().saveProduct(
      {
        id: "drop-1",
        name: "Leather Boots",
        brand: "Jamie Haller",
        priceUsd: 399,
        originalPriceUsd: 825,
        imageUrl: null,
        productUrl: "https://phia.com/products/boots",
        sourceDisplayName: "eBay",
        isSecondhand: true,
        onSale: true,
        isBestDeal: true,
        color: "Black",
        sizeDisplayName: "36",
        category: "Shoes",
        gender: null,
        isAuthenticated: null,
      },
      { collectionId: "wishlist", targetPriceUsd: 420 },
    );

    const res = await checkPriceDropsForUser();
    expect(res.drops).toHaveLength(1);
    expect(res.drops[0].productId).toBe("drop-1");

    useShoppingStore.getState().updateSavedProductPrice("drop-1", 430);
    expect(useShoppingStore.getState().getPriceDropAlerts()).toHaveLength(0);
    useShoppingStore.getState().updateSavedProductPrice("drop-1", 380);
    expect(useShoppingStore.getState().getPriceDropAlerts()).toHaveLength(1);
  });

  it("merges remote collections and saved products via hydrateFromSupabase", () => {
    useShoppingStore.getState().hydrateFromSupabase(
      [
        {
          id: "col-remote-1",
          name: "Winter Coat Hunt",
          createdAt: "2026-12-10T00:00:00.000Z",
        },
      ],
      [
        {
          id: "remote-item-1",
          name: "Oversized Wool Coat",
          brand: "Theory",
          priceUsd: 290,
          originalPriceUsd: 650,
          imageUrl: null,
          productUrl: "https://phia.com/coat",
          sourceDisplayName: "The RealReal",
          isSecondhand: true,
          onSale: true,
          isBestDeal: false,
          color: "Camel",
          sizeDisplayName: "M",
          category: "Clothing",
          gender: null,
          isAuthenticated: null,
          savedAt: "2026-12-11T00:00:00.000Z",
          collectionId: "col-remote-1",
          targetPriceUsd: 275,
          lastCheckedPriceUsd: 290,
        },
      ],
    );

    const state = useShoppingStore.getState();
    expect(state.collections.some((c) => c.id === "col-remote-1")).toBe(true);
    expect(state.isSaved("remote-item-1")).toBe(true);
  });

  it("supports replacing collection IDs, moving items, and deleting custom collections", () => {
    const store = useShoppingStore.getState();
    const created = store.createCollection("Thrift Haul");
    store.saveProduct(
      {
        id: "prod-move-1",
        name: "Vintage Blazer",
        brand: "Theory",
        priceUsd: 95,
        originalPriceUsd: 395,
        imageUrl: null,
        productUrl: "https://phia.com/blazer",
        sourceDisplayName: "Poshmark",
        isSecondhand: true,
        onSale: true,
        isBestDeal: false,
        color: "Black",
        sizeDisplayName: "S",
        category: "Clothing",
        gender: null,
        isAuthenticated: null,
      },
      { collectionId: created.id },
    );

    store.replaceCollectionId(created.id, "uuid-col-1");
    expect(useShoppingStore.getState().savedProducts[0].collectionId).toBe("uuid-col-1");

    store.moveToCollection("prod-move-1", "thrift-finds");
    expect(useShoppingStore.getState().savedProducts[0].collectionId).toBe("thrift-finds");

    store.deleteCollection("uuid-col-1");
    expect(
      useShoppingStore.getState().collections.some((c) => c.id === "uuid-col-1"),
    ).toBe(false);
  });

  it("tracks Phia reward points and blocks over-redemption", () => {
    const store = useShoppingStore.getState();
    store.earnRewardPoints("Nordstrom", 250);
    store.earnRewardPoints("Sephora", 300);
    expect(useShoppingStore.getState().rewardPoints).toBe(550);
    expect(useShoppingStore.getState().rewardsHistory).toHaveLength(2);

    const tooMuch = store.redeemRewardPoints("Nordstrom", 1000, 10);
    expect(tooMuch).toBe(false);
    expect(useShoppingStore.getState().rewardPoints).toBe(550);

    const ok = store.redeemRewardPoints("Sephora", 500, 5);
    expect(ok).toBe(true);
    expect(useShoppingStore.getState().rewardPoints).toBe(50);
    expect(useShoppingStore.getState().redemptions[0].partnerBrand).toBe("Sephora");
  });

  it("parses In-App Phia Browser scraped product JSON and flags secondhand sites", () => {
    const scraped = parseScrapedPagePayload(
      JSON.stringify({
        type: "phia_product_scrape",
        url: "https://poshmark.com/listing/reformation-silk-dress-123",
        title: "Reformation Silk Midi Dress",
        brand: "Reformation",
        priceUsd: 118,
        imageUrl: "https://example.com/dress.jpg",
      }),
    );
    expect(scraped).not.toBeNull();
    expect(scraped?.name).toBe("Reformation Silk Midi Dress");
    expect(scraped?.brand).toBe("Reformation");
    expect(scraped?.priceUsd).toBe(118);
    expect(scraped?.isSecondhand).toBe(true);

    expect(parseScrapedPagePayload("not-json")).toBeNull();
  });

  it("does not present unverified coupon codes in the fallback verdict", async () => {
    const retailVerdict = await analyzeShouldIBuy({
      title: "Cashmere Crewneck",
      brand: "Aritzia",
      priceUsd: 148,
      isSecondhand: false,
    });
    expect(retailVerdict.coupons).toHaveLength(0);
    expect(retailVerdict.couponHint).toBeNull();

    const thriftVerdict = await analyzeShouldIBuy({
      title: "Cashmere Crewneck",
      brand: "Aritzia",
      priceUsd: 55,
      isSecondhand: true,
    });
    expect(thriftVerdict.coupons).toHaveLength(0);
  });

  it("resolves a pasted secondhand product URL even when live edge fetch is offline", async () => {
    const resolved = await resolveProductFromUrl(
      "https://www.depop.com/products/vintage-leather-moto-jacket",
    );
    expect(resolved).not.toBeNull();
    expect(resolved?.name.toLowerCase()).toContain("vintage leather moto jacket");
    expect(resolved?.isSecondhand).toBe(true);
    expect(resolved?.productUrl).toBe(
      "https://www.depop.com/products/vintage-leather-moto-jacket",
    );
    expect(await resolveProductFromUrl("not a url")).toBeNull();
  });

  it("detects and normalizes product URLs vs plain search queries", () => {
    expect(looksLikeProductUrl("https://www.zara.com/us/en/jacket-p123.html")).toBe(true);
    expect(looksLikeProductUrl("depop.com/products/vintage-tee")).toBe(true);
    expect(looksLikeProductUrl("linen blazer")).toBe(false);
    expect(looksLikeProductUrl("   ")).toBe(false);

    expect(normalizeProductUrl("depop.com/products/vintage-tee")).toBe(
      "https://depop.com/products/vintage-tee",
    );
    expect(normalizeProductUrl("https://zara.com/item")).toBe(
      "https://zara.com/item",
    );
  });

  it("builds lowest-first multi-site store offers and uses best offer in AI verdict", async () => {
    const primary = {
      id: "zara-1",
      name: "Linen Blazer",
      brand: "Zara",
      priceUsd: 110,
      originalPriceUsd: null,
      imageUrl: null,
      productUrl: "https://www.zara.com/linen-blazer",
      sourceDisplayName: "Zara",
      isSecondhand: false,
      onSale: false,
      isBestDeal: false,
      color: "Beige",
      sizeDisplayName: "M",
      category: "Clothing",
      gender: null,
      isAuthenticated: null,
    };

    const matches = [
      {
        ...primary,
        id: "depop-1",
        priceUsd: 45,
        sourceDisplayName: "Depop",
        productUrl: "https://www.depop.com/products/zara-linen-blazer",
        isSecondhand: true,
      },
      {
        ...primary,
        id: "posh-1",
        priceUsd: 68,
        sourceDisplayName: "Poshmark",
        productUrl: "https://poshmark.com/listing/zara-linen-blazer",
        isSecondhand: true,
      },
    ];

    const offers = buildComparedStoreOffers(primary, matches);
    expect(offers).toHaveLength(3);
    expect(offers[0].store).toBe("Depop");
    expect(offers[0].priceUsd).toBe(45);
    expect(offers[0].isBestPrice).toBe(true);
    expect(offers[0].savingsUsd).toBe(65);
    expect(offers[1].isBestPrice).toBe(false);

    const verdict = await analyzeShouldIBuy({
      title: primary.name,
      brand: primary.brand,
      priceUsd: primary.priceUsd,
      comparedOffers: offers.map((o) => ({
        store: o.store,
        priceUsd: o.priceUsd,
        isSecondhand: o.isSecondhand,
      })),
    });
    expect(verdict.headline).toContain("$45");
    expect(verdict.headline).toContain("Depop");
    expect(verdict.verdict).toBe("steal");
  });
});
