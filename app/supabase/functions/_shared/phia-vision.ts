import { checkRateLimit, getUserIdFromJwt, rateLimitBody } from "./rate-limit.ts";
import { fetchWithTimeout } from "./fetch-with-timeout.ts";

// @ts-ignore: Deno runtime global
declare const Deno: any;

export const phiaCorsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...phiaCorsHeaders, "Content-Type": "application/json" },
  });
}

export async function requireAuthAndRateLimit(
  req: Request,
  routeKey: string,
  limitPerMinute = 20,
): Promise<Response | null> {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: phiaCorsHeaders });
  }

  const userId = getUserIdFromJwt(req.headers.get("Authorization"));
  if (!userId) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const rl = await checkRateLimit(routeKey, userId, limitPerMinute, 60);
  if (!rl.allowed) {
    return new Response(rateLimitBody(routeKey, 60), {
      status: rl.status,
      headers: rl.headers,
    });
  }

  return null;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function fetchImageInlineData(
  imageUrl: string,
): Promise<{ mimeType: string; data: string }> {
  if (imageUrl.startsWith("data:")) {
    const match = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      return { mimeType: match[1], data: match[2] };
    }
  }
  const res = await fetchWithTimeout(imageUrl, { method: "GET" }, { timeoutMs: 15_000, retries: 1 });
  if (!res.ok) {
    throw new Error(`Failed to fetch image (${res.status})`);
  }
  const buffer = await res.arrayBuffer();
  return {
    mimeType: res.headers.get("content-type") || "image/jpeg",
    data: arrayBufferToBase64(buffer),
  };
}

/**
 * Runs a vision prompt ported from Phia-Signal. Uses Anthropic Claude if
 * ANTHROPIC_API_KEY is configured, otherwise LookAI's GOOGLE_GEMINI_API_KEY.
 */
export async function runPhiaVisionPrompt(
  imageUrls: string[],
  promptText: string,
  maxTokens = 256,
): Promise<string> {
  const urls = imageUrls.slice(0, 5);
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");

  if (anthropicKey) {
    const imageBlocks = urls.map((url) => ({
      type: "image",
      source: { type: "url", url },
    }));
    const res = await fetchWithTimeout(
      "https://api.anthropic.com/v1/messages",
      {
        method: "POST",
        headers: {
          "x-api-key": anthropicKey,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-opus-4-6",
          max_tokens: maxTokens,
          messages: [
            {
              role: "user",
              content: [...imageBlocks, { type: "text", text: promptText }],
            },
          ],
        }),
      },
      { timeoutMs: 30_000 },
    );
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Anthropic API error (${res.status}): ${errText}`);
    }
    const data = await res.json();
    return String(data?.content?.[0]?.text ?? "").trim();
  }

  const geminiKey =
    Deno.env.get("GOOGLE_GEMINI_API_KEY") ||
    Deno.env.get("EXPO_PUBLIC_GEMINI_API_KEY");
  if (!geminiKey) {
    throw new Error("Missing GOOGLE_GEMINI_API_KEY environment variable");
  }

  const inlineImages = await Promise.all(urls.map(fetchImageInlineData));
  const parts = [
    ...inlineImages.map((img) => ({
      inlineData: { mimeType: img.mimeType, data: img.data },
    })),
    { text: promptText },
  ];

  const geminiUrl =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
  const res = await fetchWithTimeout(
    geminiUrl,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": geminiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { maxOutputTokens: maxTokens },
      }),
    },
    { timeoutMs: 30_000 },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return String(
    data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "",
  ).trim();
}
