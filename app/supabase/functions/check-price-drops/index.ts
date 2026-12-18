// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { jsonResponse, requireAuthAndRateLimit } from "../_shared/phia-vision.ts";
import { getUserIdFromJwt } from "../_shared/rate-limit.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";

// @ts-ignore: Deno global
declare const Deno: any;

function extractPriceFromHtml(html: string): number | null {
  const metaMatch =
    html.match(/property=["']product:price:amount["'][^>]+content=["']([0-9.,]+)["']/i) ||
    html.match(/content=["']([0-9.,]+)["'][^>]+property=["']product:price:amount["']/i) ||
    html.match(/property=["']og:price:amount["'][^>]+content=["']([0-9.,]+)["']/i) ||
    html.match(/itemprop=["']price["'][^>]+content=["']([0-9.,]+)["']/i) ||
    html.match(/"price"\s*:\s*"?([0-9.,]+)"?/i);
  if (!metaMatch) return null;
  const val = Number.parseFloat(metaMatch[1].replace(/,/g, ""));
  return Number.isFinite(val) && val > 0 ? val : null;
}

async function sendExpoPushNotification(
  pushToken: string,
  title: string,
  body: string,
  data: Record<string, unknown>,
) {
  if (!/^Expo(nent)?PushToken\[.+\]$/.test(pushToken)) return;
  try {
    await fetchWithTimeout(
      "https://exp.host/--/api/v2/push/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          to: pushToken,
          sound: "default",
          title,
          body,
          data,
        }),
      },
      { timeoutMs: 4000, retries: 0 },
    );
  } catch {
    // Non-fatal push delivery failure
  }
}

function getJwtRole(authHeader: string): string | null {
  if (!authHeader.startsWith("Bearer ")) return null;
  const parts = authHeader.slice(7).trim().split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return typeof payload?.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

serve(async (req) => {
  const authHeader = req.headers.get("Authorization") ?? "";
  const isServiceRole = getJwtRole(authHeader) === "service_role";

  if (!isServiceRole) {
    const guard = await requireAuthAndRateLimit(req, "check-price-drops", 10);
    if (guard) return guard;
  }

  try {
    const userId = getUserIdFromJwt(authHeader);
    if (!isServiceRole && !userId) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
      Deno.env.get("SUPABASE_ANON_KEY") ??
      "";

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: isServiceRole ? undefined : { headers: { Authorization: authHeader } },
    });

    let query = supabase
      .from("saved_products")
      .select("*")
      .not("target_price_usd", "is", null)
      .limit(isServiceRole ? 50 : 25);

    if (!isServiceRole && userId) {
      query = query.eq("user_id", userId);
    }

    const { data: tracked, error } = await query;

    if (error) {
      return jsonResponse({ error: error.message }, 500);
    }

    const drops: Array<{
      productId: string;
      title: string;
      priceUsd: number;
      targetPriceUsd: number;
    }> = [];
    const checkedPrices: Array<{ productId: string; priceUsd: number }> = [];

    for (const row of tracked ?? []) {
      const target = Number(row.target_price_usd);
      let latestPrice =
        row.price_usd !== null ? Number(row.price_usd) : null;

      if (typeof row.product_url === "string" && row.product_url.startsWith("http")) {
        try {
          const res = await fetchWithTimeout(
            row.product_url,
            { method: "GET", headers: { "User-Agent": "Mozilla/5.0 LookAI/1.0" } },
            { timeoutMs: 4500, retries: 0 },
          );
          if (res.ok) {
            const html = await res.text();
            const parsed = extractPriceFromHtml(html);
            if (parsed !== null) {
              latestPrice = parsed;
            }
          }
        } catch {
          // keep stored price
        }
      }

      if (latestPrice !== null && latestPrice !== Number(row.price_usd)) {
        await supabase
          .from("saved_products")
          .update({
            price_usd: latestPrice,
            updated_at: new Date().toISOString(),
          })
          .eq("id", row.id);
      }

      if (latestPrice !== null) {
        checkedPrices.push({
          productId: String(row.external_product_id),
          priceUsd: latestPrice,
        });
      }

      const alreadyAlertedToday =
        row.last_price_alert_at &&
        Date.now() - new Date(row.last_price_alert_at).getTime() < 24 * 60 * 60 * 1000;

      if (latestPrice !== null && latestPrice <= target) {
        drops.push({
          productId: String(row.external_product_id),
          title: String(row.title),
          priceUsd: latestPrice,
          targetPriceUsd: target,
        });

        if (!alreadyAlertedToday) {
          await supabase.from("notifications").insert({
            user_id: row.user_id,
            actor_id: row.user_id,
            type: "price_drop",
            reaction_type: `${row.brand ?? "Deal"} · $${latestPrice}`,
            is_read: false,
          });
          await supabase
            .from("saved_products")
            .update({ last_price_alert_at: new Date().toISOString() })
            .eq("id", row.id);

          const { data: profile } = await supabase
            .from("user_profiles")
            .select("expo_push_token, notifications_enabled")
            .eq("user_id", row.user_id)
            .maybeSingle();

          if (profile?.notifications_enabled && typeof profile.expo_push_token === "string") {
            await sendExpoPushNotification(
              profile.expo_push_token,
              "Price Drop Alert",
              `${String(row.title)} dropped to $${latestPrice} (target $${target})!`,
              {
                type: "price_drop",
                productId: String(row.external_product_id),
                productUrl: String(row.product_url ?? ""),
              },
            );
          }
        }
      }
    }

    return jsonResponse({
      mode: isServiceRole ? "scheduled-sweep" : "user",
      checked: (tracked ?? []).length,
      checkedPrices,
      drops,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: msg }, 500);
  }
});
