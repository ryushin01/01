import { z } from "zod";

export const CATEGORIES = [
  "sunglasses",
  "suits",
  "ties",
  "bracelets",
  "rings",
  "necklaces",
] as const;
export const categorySchema = z.enum(CATEGORIES);
export type Category = z.infer<typeof categorySchema>;

export const OCCASIONS = ["business", "wedding", "party", "daily"] as const;
export const occasionSchema = z.enum(OCCASIONS);
export type Occasion = z.infer<typeof occasionSchema>;

export const STYLES = ["minimal", "classic", "bold", "avant"] as const;
export const styleSchema = z.enum(STYLES);
export type Style = z.infer<typeof styleSchema>;

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const localized = z.object({ ko: z.string().min(1), en: z.string().min(1) });
export type Localized = z.infer<typeof localized>;

export const metalSchema = z.enum(["silver", "gold", "rose", "black"]);
export type Metal = z.infer<typeof metalSchema>;

/** 상품 이미지를 만드는 렌더 스튜디오(apps/web/scripts/product-studio)가 읽는 모양 값 */
export const renderSpecSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("sunglasses"),
    shape: z.enum(["square", "cat", "round", "shield", "rect", "oval"]),
    frame: hex,
    /** 0이면 불투명, 0.4 정도면 투명 아세테이트 */
    frameClarity: z.number().min(0).max(1),
    lens: hex,
    accent: metalSchema,
    thickness: z.number().min(0.5).max(1.6),
  }),
  z.object({
    kind: z.literal("suits"),
    cloth: hex,
    pattern: z.enum(["solid", "pinstripe", "check", "herringbone"]),
    patternColor: hex,
    lapel: z.enum(["notch", "peak", "shawl"]),
    buttons: z.union([z.literal(1), z.literal(2), z.literal(6)]),
  }),
  z.object({
    kind: z.literal("ties"),
    base: hex,
    pattern: z.enum(["solid", "stripe", "dot", "grenadine", "medallion"]),
    accent: hex,
    width: z.number().min(6).max(9),
  }),
  z.object({
    kind: z.literal("bracelets"),
    style: z.enum(["curb", "cuff", "bead", "cable", "bangle", "box"]),
    metal: metalSchema,
    stone: hex.optional(),
  }),
  z.object({
    kind: z.literal("rings"),
    style: z.enum(["band", "signet", "chunky", "stone", "twist", "stack"]),
    metal: metalSchema,
    stone: hex.optional(),
  }),
  z.object({
    kind: z.literal("necklaces"),
    style: z.enum(["curb", "cable", "bar", "pearl", "snake", "link"]),
    metal: metalSchema,
    stone: hex.optional(),
  }),
]);
export type RenderSpec = z.infer<typeof renderSpecSchema>;

export const productSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  category: categorySchema,
  name: localized,
  summary: localized,
  material: localized,
  price: z.number().int().positive(),
  /** 이벤트 할인율(%). 0이면 할인 없음 */
  discountRate: z.number().int().min(0).max(70),
  styles: z.array(styleSchema).min(1),
  occasions: z.array(occasionSchema).min(1),
  /** 같이 사면 좋은 카테고리 */
  pairsWith: z.array(categorySchema),
  stock: z.number().int().nonnegative(),
  render: renderSpecSchema,
});
export type Product = z.infer<typeof productSchema>;

export function productImagePath(slug: string): string {
  return `/products/${slug}.webp`;
}
