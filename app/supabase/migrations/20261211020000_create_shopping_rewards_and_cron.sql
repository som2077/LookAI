-- Phia Rewards ledger, gift card redemptions, and background scheduler extensions.

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE TABLE IF NOT EXISTS public.shopping_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  external_product_id TEXT,
  merchant TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'redeemed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shopping_rewards_user
  ON public.shopping_rewards (user_id, created_at DESC);

ALTER TABLE public.shopping_rewards ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'shopping_rewards' AND policyname = 'shopping_rewards_owner_select') THEN
    CREATE POLICY "shopping_rewards_owner_select" ON public.shopping_rewards FOR SELECT USING ((auth.jwt() ->> 'sub'::text) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'shopping_rewards' AND policyname = 'shopping_rewards_owner_insert') THEN
    CREATE POLICY "shopping_rewards_owner_insert" ON public.shopping_rewards FOR INSERT WITH CHECK ((auth.jwt() ->> 'sub'::text) = user_id);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.reward_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  partner_brand TEXT NOT NULL,
  points_spent INTEGER NOT NULL,
  gift_card_value_usd NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reward_redemptions_user
  ON public.reward_redemptions (user_id, created_at DESC);

ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'reward_redemptions' AND policyname = 'reward_redemptions_owner_select') THEN
    CREATE POLICY "reward_redemptions_owner_select" ON public.reward_redemptions FOR SELECT USING ((auth.jwt() ->> 'sub'::text) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'reward_redemptions' AND policyname = 'reward_redemptions_owner_insert') THEN
    CREATE POLICY "reward_redemptions_owner_insert" ON public.reward_redemptions FOR INSERT WITH CHECK ((auth.jwt() ->> 'sub'::text) = user_id);
  END IF;
END $$;
