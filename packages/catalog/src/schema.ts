/**
 * 상품 데이터의 "모양"을 정하는 파일.
 *
 * zod는 값이 약속한 모양인지 실행 중에 검사하는 라이브러리다. TypeScript 타입은 빌드가 끝나면 사라지지만
 * zod 스키마는 남아서 URL·폼·저장소처럼 바깥에서 들어온 값을 검사할 수 있다.
 * 여기서는 스키마를 먼저 쓰고 `z.infer`로 타입을 뽑아내, 스키마와 타입이 어긋날 일이 없게 한다.
 *
 * `zod/mini`는 zod의 가벼운 판이다. `z.string().min(1)`처럼 메서드를 잇는 대신
 * `z.string().check(z.minLength(1))`처럼 검사 함수를 `check`에 넘긴다. 쓰지 않는 검사는 번들에서 빠져 브라우저가 받는 양이 준다.
 */
import * as z from "zod/mini";

// 카테고리 여섯 개. `as const`를 붙이면 타입이 string[]이 아니라 이 여섯 글자 그대로("sunglasses" | "suits" | …)로 굳는다.
// 배열로 둔 까닭은 화면에서 `CATEGORIES.map(...)`으로 메뉴·지도 표식을 만들 때 순서가 필요해서다.
export const CATEGORIES = [
  "sunglasses",
  "suits",
  "ties",
  "bracelets",
  "rings",
  "necklaces",
] as const;
// 위 배열에 있는 값만 통과시키는 검사기. 주소의 `/shop/category/<값>`이 진짜 카테고리인지 볼 때 쓴다.
export const categorySchema = z.enum(CATEGORIES);
// 스키마에서 타입을 뽑는다. `typeof categorySchema`는 값 → 타입, `z.infer<…>`는 검사기가 통과시키는 값의 타입.
export type Category = z.infer<typeof categorySchema>;

// 상품이 어울리는 자리(출근·결혼식·파티·일상). 추천과 상담 봇이 쓴다.
export const OCCASIONS = ["business", "wedding", "party", "daily"] as const;
export const occasionSchema = z.enum(OCCASIONS);
export type Occasion = z.infer<typeof occasionSchema>;

// 상품의 분위기(미니멀·클래식·볼드·아방가르드). 스타일 추천 설문이 쓴다.
export const STYLES = ["minimal", "classic", "bold", "avant"] as const;
export const styleSchema = z.enum(STYLES);
export type Style = z.infer<typeof styleSchema>;

// 색은 "#1a2b3c"처럼 # 뒤에 16진수 여섯 자리만 받는다. 정규식 끝의 i는 대소문자를 가리지 않는다는 뜻.
const hex = z.string().check(z.regex(/^#[0-9a-f]{6}$/i));
// 한국어·영어를 함께 담는 글. 두 언어 모두 한 글자 이상이어야 한다(번역을 빠뜨리면 여기서 걸린다).
const localized = z.object({
  ko: z.string().check(z.minLength(1)),
  en: z.string().check(z.minLength(1)),
});
export type Localized = z.infer<typeof localized>;

// 금속 색 네 가지(은·금·로즈골드·검정)
export const metalSchema = z.enum(["silver", "gold", "rose", "black"]);
export type Metal = z.infer<typeof metalSchema>;

/**
 * 상품 이미지를 만드는 렌더 스튜디오(apps/web/scripts/product-studio)가 읽는 모양 값.
 *
 * `discriminatedUnion("kind", …)`은 "kind 값에 따라 나머지 칸이 달라지는 묶음"이다.
 * kind가 "sunglasses"면 렌즈 모양·테 색이 있고, "rings"면 금속·보석이 있다.
 * TypeScript도 `if (render.kind === "sunglasses")` 안에서는 선글라스 칸만 있다고 알아챈다(타입 좁히기).
 */
export const renderSpecSchema = z.discriminatedUnion("kind", [
  z.object({
    // 선글라스: 렌즈 윤곽 여섯 가지, 테 색, 렌즈 색, 금속 장식 색, 테 두께
    kind: z.literal("sunglasses"),
    shape: z.enum(["square", "cat", "round", "shield", "rect", "oval"]),
    frame: hex,
    // 테의 투명도. 0이면 불투명, 0.4 정도면 속이 비치는 투명 아세테이트
    frameClarity: z.number().check(z.gte(0), z.lte(1)),
    lens: hex,
    accent: metalSchema,
    thickness: z.number().check(z.gte(0.5), z.lte(1.6)),
  }),
  z.object({
    // 슈트: 원단 색, 무늬(민무늬·핀스트라이프·체크·헤링본)와 무늬 색, 라펠 모양, 단추 수
    kind: z.literal("suits"),
    cloth: hex,
    pattern: z.enum(["solid", "pinstripe", "check", "herringbone"]),
    patternColor: hex,
    lapel: z.enum(["notch", "peak", "shawl"]),
    // 단추는 1·2·6개만 있다. `z.literal(2)`는 "정확히 숫자 2"만 통과시킨다.
    buttons: z.union([z.literal(1), z.literal(2), z.literal(6)]),
  }),
  z.object({
    // 넥타이: 바탕색, 무늬, 포인트 색, 폭(cm)
    kind: z.literal("ties"),
    base: hex,
    pattern: z.enum(["solid", "stripe", "dot", "grenadine", "medallion"]),
    accent: hex,
    width: z.number().check(z.gte(6), z.lte(9)),
  }),
  z.object({
    // 팔찌: 체인·커프·비드 같은 만듦새, 금속, 보석 색(없을 수 있어 optional)
    kind: z.literal("bracelets"),
    style: z.enum(["curb", "cuff", "bead", "cable", "bangle", "box"]),
    metal: metalSchema,
    stone: z.optional(hex),
  }),
  z.object({
    // 반지: 밴드·시그넷·스톤 같은 만듦새, 금속, 보석 색
    kind: z.literal("rings"),
    style: z.enum(["band", "signet", "chunky", "stone", "twist", "stack"]),
    metal: metalSchema,
    stone: z.optional(hex),
  }),
  z.object({
    // 목걸이: 체인 종류·바·진주, 금속, 보석 색
    kind: z.literal("necklaces"),
    style: z.enum(["curb", "cable", "bar", "pearl", "snake", "link"]),
    metal: metalSchema,
    stone: z.optional(hex),
  }),
]);
export type RenderSpec = z.infer<typeof renderSpecSchema>;

/**
 * 상품 한 개의 모양. 상품 목록(products.ts)의 모든 항목이 이 모양을 따른다.
 */
export const productSchema = z.object({
  // 주소에 쓰는 이름(예: orbit-01-black). 소문자·숫자·하이픈만 받아 주소가 깨질 일이 없다.
  slug: z.string().check(z.regex(/^[a-z0-9-]+$/)),
  category: categorySchema,
  name: localized,
  summary: localized,
  material: localized,
  // 정가(원). 양의 정수만.
  price: z.int().check(z.positive()),
  // 이벤트 할인율(%). 0이면 할인 없음, 최대 70
  discountRate: z.int().check(z.gte(0), z.lte(70)),
  // 스타일·자리는 적어도 하나씩 있어야 추천에 걸린다.
  styles: z.array(styleSchema).check(z.minLength(1)),
  occasions: z.array(occasionSchema).check(z.minLength(1)),
  // 같이 사면 좋은 카테고리(상품 상세의 "함께 하면 좋은 상품")
  pairsWith: z.array(categorySchema),
  // 재고. 0이면 "품절"이라 담을 수 없다.
  stock: z.int().check(z.nonnegative()),
  // 이 상품의 그림을 어떻게 만들지(위의 renderSpecSchema)
  render: renderSpecSchema,
});
export type Product = z.infer<typeof productSchema>;

/**
 * 상품 그림의 주소. 그림은 apps/web/public/products/<slug>.webp에 미리 만들어 둔다.
 * 주소 만드는 규칙을 한 곳에 두면 폴더를 옮길 때 이 함수만 고치면 된다.
 */
export function productImagePath(slug: string): string {
  return `/products/${slug}.webp`;
}
