import { salePrice } from "./pricing";
import { PRODUCTS } from "./products";
import type { Category, Occasion, Product, Style } from "./schema";

export interface RecommendInput {
  /** 보고 있거나 장바구니에 담은 상품 */
  basedOn?: readonly string[];
  occasion?: Occasion;
  styles?: readonly Style[];
  /** 할인가 기준 최대 금액(원) */
  budget?: number;
  categories?: readonly Category[];
  limit?: number;
}

export interface Recommendation {
  product: Product;
  score: number;
  reasons: Array<"pairs" | "occasion" | "style" | "deal">;
}

/**
 * 규칙 기반 추천.
 * - 기준 상품과 어울리는 카테고리(pairsWith) +4
 * - 상황이 맞으면 +3, 스타일이 하나 맞을 때마다 +2
 * - 할인율 10%마다 +0.5
 * 기준 상품 자신과 예산을 넘는 상품, 재고 없는 상품은 뺀다.
 */
export function recommend(
  input: RecommendInput,
  catalog: readonly Product[] = PRODUCTS,
): Recommendation[] {
  const basedOn = new Set(input.basedOn ?? []);
  const bases = catalog.filter((product) => basedOn.has(product.slug));
  const pairCategories = new Set(bases.flatMap((product) => product.pairsWith));
  const baseCategories = new Set(bases.map((product) => product.category));
  const limit = input.limit ?? 4;

  return catalog
    .filter((product) => !basedOn.has(product.slug) && product.stock > 0)
    .filter((product) => input.budget === undefined || salePrice(product) <= input.budget)
    .filter((product) => !input.categories?.length || input.categories.includes(product.category))
    .map((product) => {
      let score = 0;
      const reasons: Recommendation["reasons"] = [];
      if (pairCategories.has(product.category) && !baseCategories.has(product.category)) {
        score += 4;
        reasons.push("pairs");
      }
      if (input.occasion && product.occasions.includes(input.occasion)) {
        score += 3;
        reasons.push("occasion");
      }
      const styleHits = product.styles.filter((style) => input.styles?.includes(style)).length;
      if (styleHits > 0) {
        score += styleHits * 2;
        reasons.push("style");
      }
      if (product.discountRate >= 20) reasons.push("deal");
      score += (product.discountRate / 10) * 0.5;
      return { product, score, reasons };
    })
    .sort((a, b) => b.score - a.score || a.product.slug.localeCompare(b.product.slug))
    .slice(0, limit);
}
