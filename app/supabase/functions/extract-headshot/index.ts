// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  fetchImageInlineData,
  jsonResponse,
  requireAuthAndRateLimit,
} from "../_shared/phia-vision.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";

// @ts-ignore: Deno runtime global
declare const Deno: any;

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "extract-headshot", 20);
  if (guard) return guard;

  try {
    const body = await req.json();
    const imageUrl: string | undefined = body.imageUrl ?? body.imageUrls?.[0];

    if (!imageUrl) {
      return jsonResponse({ error: "No image URL provided" }, 400);
    }

    const geminiKey =
      Deno.env.get("GOOGLE_GEMINI_API_KEY") ||
      Deno.env.get("EXPO_PUBLIC_GEMINI_API_KEY");
    if (!geminiKey) {
      return jsonResponse({ error: "Missing GOOGLE_GEMINI_API_KEY" }, 500);
    }

    const { mimeType, data: base64Image } = await fetchImageInlineData(imageUrl);

    const prompt = `Detect the person's face in this image and return a bounding box for a headshot crop.

The crop should include:
- The full head from top of hair to just below the chin
- Some neck and upper shoulders for a natural headshot framing
- A bit of padding around the face for breathing room

Return ONLY a JSON object with these normalized coordinates (0 to 1 range relative to image dimensions):
{"x": <left>, "y": <top>, "width": <width>, "height": <height>}

Nothing else. Just the JSON.`;

    const res = await fetchWithTimeout(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { inlineData: { mimeType, data: base64Image } },
                { text: prompt },
              ],
            },
          ],
        }),
      },
      { timeoutMs: 30_000 },
    );

    if (!res.ok) {
      const errText = await res.text();
      return jsonResponse({ error: `Gemini error: ${errText}` }, 502);
    }

    const result = await res.json();
    const raw = String(
      result?.candidates?.[0]?.content?.parts?.[0]?.text ?? "",
    ).trim();

    const jsonMatch = raw.match(/\{[\s\S]*?\}/);
    if (!jsonMatch) {
      return jsonResponse({ error: "Could not parse face bounds" }, 422);
    }

    const bounds = JSON.parse(jsonMatch[0]) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };

    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const crop = {
      x: clamp(bounds.x),
      y: clamp(bounds.y),
      width: clamp(bounds.width),
      height: clamp(bounds.height),
    };

    if (crop.x + crop.width > 1) crop.width = 1 - crop.x;
    if (crop.y + crop.height > 1) crop.height = 1 - crop.y;

    return jsonResponse({
      crop,
      imageBase64: `data:${mimeType};base64,${base64Image}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});
