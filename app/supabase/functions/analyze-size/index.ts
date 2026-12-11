// @ts-ignore: Deno import
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  jsonResponse,
  requireAuthAndRateLimit,
  runPhiaVisionPrompt,
} from "../_shared/phia-vision.ts";

const VALID_CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] as const;
const VALID_PANT_SIZES = ["26", "28", "30", "32", "34", "36", "38", "40"] as const;

type ClothingSize = (typeof VALID_CLOTHING_SIZES)[number];
type PantSize = (typeof VALID_PANT_SIZES)[number];

serve(async (req) => {
  const guard = await requireAuthAndRateLimit(req, "analyze-size", 20);
  if (guard) return guard;

  try {
    const { imageUrls }: { imageUrls?: string[] } = await req.json();

    if (!imageUrls?.length) {
      return jsonResponse({ error: "No image URLs provided" }, 400);
    }

    const count = Math.min(imageUrls.length, 5);
    const prompt = `Analyze the body proportions of the person in ${count > 1 ? "these full-body photos" : "this full-body photo"}.

Estimate their most likely clothing size (top/dress) and pant waist size.

Clothing size options: XS, S, M, L, XL, XXL, XXXL
Pant waist size options (inches): 26, 28, 30, 32, 34, 36, 38, 40

Reply with ONLY two values separated by a comma: clothing_size,pant_size
For example: M,32

Nothing else.`;

    const raw = await runPhiaVisionPrompt(imageUrls, prompt, 32);
    const parts = raw.split(",").map((s) => s.trim());

    const clothingSize: ClothingSize | undefined = VALID_CLOTHING_SIZES.find(
      (s) => parts[0]?.toUpperCase() === s,
    );
    const pantSize: PantSize | undefined = VALID_PANT_SIZES.find(
      (s) => parts[1] === s,
    );

    if (!clothingSize && !pantSize) {
      return jsonResponse({ error: "Could not determine sizes" }, 422);
    }

    return jsonResponse({
      clothingSize: clothingSize ?? null,
      pantSize: pantSize ?? null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});
