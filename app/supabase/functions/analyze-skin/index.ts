// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  jsonResponse,
  requireAuthAndRateLimit,
  runPhiaVisionPrompt,
} from "../_shared/phia-vision.ts";

const VALID_TONES = ["fair", "light", "medium", "tan", "deep", "rich"] as const;
type SkinTone = (typeof VALID_TONES)[number];

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "analyze-skin", 20);
  if (guard) return guard;

  try {
    const { imageUrls }: { imageUrls?: string[] } = await req.json();

    if (!imageUrls?.length) {
      return jsonResponse({ error: "No image URLs provided" }, 400);
    }

    const count = Math.min(imageUrls.length, 5);
    const prompt = `Analyze the skin tone of the person in ${count > 1 ? "these photos" : "this photo"}.

Choose exactly one of these six categories that best matches their natural skin tone:

- fair    → very light skin, pink/rosy undertones
- light   → light skin, neutral or slightly warm undertones
- medium  → medium skin, olive or warm undertones
- tan     → golden brown, tanned skin
- deep    → deep brown skin
- rich    → very deep, dark brown or ebony skin

Reply with ONLY the single lowercase word. Nothing else.`;

    const raw = (await runPhiaVisionPrompt(imageUrls, prompt, 16)).toLowerCase();
    const skinTone: SkinTone | undefined = VALID_TONES.find((t) => raw.includes(t));

    if (!skinTone) {
      return jsonResponse({ error: "Could not determine skin tone" }, 422);
    }

    return jsonResponse({ skinTone });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});
