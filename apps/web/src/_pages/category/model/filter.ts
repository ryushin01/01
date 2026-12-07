/**
 * 카테고리 목록의 가격대·스타일 거르기와, 그 조건을 주소(`?sort=…&price=…&style=…`)로 만들기.
 * 상품이 48개뿐이라 서버 없이 브라우저에서 바로 계산한다(공개 데모와 오프라인에서도 똑같이 동작한다).
 * 카테고리 화면에서만 쓰므로 이 페이지 슬라이스에 둔다(공용 entities에 두면 상품을 쓰는 모든 화면의 번들에 딸려 간다).
 */
import { type Product, type Style, salePrice, styleSchema } from "@01/catalog";
import type { ProductSort } from "@/entities/product";

// 가격대 선택지. 주소에 쓰는 값이며 "all"은 거르지 않음이다.
export const PRICE_RANGES = ["all", "under-100k", "100k-300k", "over-300k"] as const;
export type PriceRange = (typeof PRICE_RANGES)[number];

// 가격대별 [이상, 미만] 범위(원). 할인가 기준이다.
const PRICE_BOUNDS: Record<PriceRange, readonly [number, number]> = {
  all: [0, Number.POSITIVE_INFINITY],
  "under-100k": [0, 100_000],
  "100k-300k": [100_000, 300_000],
  "over-300k": [300_000, Number.POSITIVE_INFINITY],
};

/**
 * 주소에서 온 가격대 값을 확인한다. 모르는 값은 "all"(주소는 누구나 고쳐 쓸 수 있다).
 */
export function parsePriceRange(value: string | null | undefined): PriceRange {
  return PRICE_RANGES.find((range) => range === value) ?? "all";
}

/**
 * 주소에서 온 스타일 값을 확인한다. 모르는 값은 null(거르지 않음).
 */
export function parseStyle(value: string | null | undefined): Style | null {
  const parsed = styleSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

// 목록을 거르는 조건
export interface ProductFilter {
  price: PriceRange;
  style: Style | null;
}

/**
 * 가격대와 스타일로 거른다. 두 조건을 모두 만족하는 상품만 남는다.
 */
export function filterProducts(products: readonly Product[], filter: ProductFilter): Product[] {
  const [from, to] = PRICE_BOUNDS[filter.price];
  return products.filter((product) => {
    const price = salePrice(product);
    if (price < from || price >= to) return false;
    return filter.style === null || product.styles.includes(filter.style);
  });
}

/**
 * 목록 조건을 주소의 물음표 뒷부분으로 만든다. 기본값(추천순·전체)은 적지 않아 주소가 짧게 남는다.
 * { sort: "price-asc", price: "all", style: "bold" } → "?sort=price-asc&style=bold", 모두 기본값이면 ""
 */
export function listingQuery(options: {
  sort: ProductSort;
  price: PriceRange;
  style: Style | null;
}): string {
  const params = new URLSearchParams();
  if (options.sort !== "popular") params.set("sort", options.sort);
  if (options.price !== "all") params.set("price", options.price);
  if (options.style) params.set("style", options.style);
  const text = params.toString();
  return text ? `?${text}` : "";
}
