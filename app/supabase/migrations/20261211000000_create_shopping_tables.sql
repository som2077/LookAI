-- Shopping collections, saved products with price-drop tracking,
-- and shared fitting room carts synced to Supabase.

CREATE TABLE IF NOT EXISTS public.shopping_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shopping_collections_user
  ON public.shopping_collections (user_id, created_at DESC);

ALTER TABLE public.shopping_collections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "shopping_collections_owner_select"
  ON public.shopping_collections FOR SELECT
  USING ((auth.jwt() ->> 'sub'::text) = user_id);

CREATE POLICY "shopping_collections_owner_insert"
  ON public.shopping_collections FOR INSERT
  WITH CHECK ((auth.jwt() ->> 'sub'::text) = user_id);

CREATE POLICY "shopping_collections_owner_update"
  ON public.shopping_collections FOR UPDATE
  USING ((auth.jwt() ->> 'sub'::text) = user_id)
  WITH CHECK ((auth.jwt() ->> 'sub'::text) = user_id);

CREATE POLICY "shopping_collections_owner_delete"
  ON public.shopping_collections FOR DELETE
  USING ((auth.jwt() ->> 'sub'::text) = user_id);

-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.saved_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  collection_id UUID REFERENCES public.shopping_collections(id) ON DELETE SET NULL,
  external_product_id TEXT NOT NULL,
  title TEXT NOT NULL,
  brand TEXT,
  price_usd NUMERIC(10, 2),
  original_price_usd NUMERIC(10, 2),
  target_price_usd NUMERIC(10, 2),
  image_url TEXT,
  product_url TEXT,
  source_name TEXT,
  is_secondhand BOOLEAN NOT NULL DEFAULT FALSE,
  color TEXT,
  size_label TEXT,
  price_verdict TEXT,
  resale_min_usd NUMERIC(10, 2),
  resale_max_usd NUMERIC(10, 2),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, external_product_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_products_user
  ON public.saved_products (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_saved_products_collection
  ON public.saved_products (collection_id);

ALTER TABLE public.saved_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saved_products_owner_select"
  ON public.saved_products FOR SELECT
  USING ((auth.jwt() ->> 'sub'::text) = user_id);

CREATE POLICY "saved_products_owner_insert"
  ON public.saved_products FOR INSERT
  WITH CHECK ((auth.jwt() ->> 'sub'::text) = user_id);

CREATE POLICY "saved_products_owner_update"
  ON public.saved_products FOR UPDATE
  USING ((auth.jwt() ->> 'sub'::text) = user_id)
  WITH CHECK ((auth.jwt() ->> 'sub'::text) = user_id);

CREATE POLICY "saved_products_owner_delete"
  ON public.saved_products FOR DELETE
  USING ((auth.jwt() ->> 'sub'::text) = user_id);

-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shared_cart_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT 'LookAI User',
  vote TEXT CHECK (vote IN ('cop', 'drop')),
  comment_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shared_cart_feedback_cart_item
  ON public.shared_cart_feedback (cart_id, item_id, created_at ASC);

ALTER TABLE public.shared_cart_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "shared_cart_feedback_read_all_authed"
  ON public.shared_cart_feedback FOR SELECT
  USING ((auth.jwt() ->> 'sub'::text) IS NOT NULL);

CREATE POLICY "shared_cart_feedback_owner_insert"
  ON public.shared_cart_feedback FOR INSERT
  WITH CHECK ((auth.jwt() ->> 'sub'::text) = user_id);

CREATE POLICY "shared_cart_feedback_owner_delete"
  ON public.shared_cart_feedback FOR DELETE
  USING ((auth.jwt() ->> 'sub'::text) = user_id);
