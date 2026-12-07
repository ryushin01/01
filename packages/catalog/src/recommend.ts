/**
 * 규칙 기반 추천. 기계 학습 없이 점수 규칙 몇 개로 고른다.
 * 쓰는 곳: 상품 상세의 "함께 하면 좋은 상품", 스타일 추천 설문, 쇼핑몰의 "새로 들어온 상품".
 */
import { salePrice } from "./pricing";
import { PRODUCTS } from "./products";
import type { Category, Occasion, Product, Style } from "./schema";

/**
 * 추천에 넘기는 조건. 모든 칸이 선택(?)이라 필요한 것만 넘긴다.
 */
export interface RecommendInput {
  // 보고 있거나 장바구니에 담은 상품의 slug. `readonly`는 "이 함수가 배열을 바꾸지 않는다"는 약속이다.
  basedOn?: readonly string[];
  // 어떤 자리에 입을지
  occasion?: Occasion;
  // 좋아하는 스타일(여러 개)
  styles?: readonly Style[];
  // 할인가 기준 최대 금액(원)
  budget?: number;
  // 이 카테고리 안에서만 고르기
  categories?: readonly Category[];
  // 몇 개까지(기본 4)
  limit?: number;
}

/**
 * 추천 결과 한 줄: 상품, 점수, 그리고 "왜 추천했는지"(화면에 이유를 적어 준다).
 */
export interface Recommendation {
  product: Product;
  score: number;
  reasons: Array<"pairs" | "occasion" | "style" | "deal">;
}

/**
 * 조건에 맞는 상품을 점수순으로 고른다.
 * - 기준 상품과 어울리는 카테고리(pairsWith)면 +4
 * - 자리가 맞으면 +3, 스타일이 하나 맞을 때마다 +2
 * - 할인율 10%마다 +0.5
 * 기준 상품 자신, 예산을 넘는 상품, 재고 없는 상품은 뺀다.
 * `catalog`의 기본값이 PRODUCTS라 평소에는 넘기지 않고, 테스트에서만 작은 가짜 목록을 넘긴다.
 */
export function recommend(
  input: RecommendInput,
  catalog: readonly Product[] = PRODUCTS,
): Recommendation[] {
  // Set은 "들어 있나?"를 빠르게 묻는 묶음이다(배열의 includes보다 빠르고 뜻이 분명하다).
  const basedOn = new Set(input.basedOn ?? []);
  // 기준 상품들
  const bases = catalog.filter((product) => basedOn.has(product.slug));
  // 기준 상품과 어울리는 카테고리. flatMap은 배열의 배열을 한 겹으로 펴 준다.
  const pairCategories = new Set(bases.flatMap((product) => product.pairsWith));
  // 기준 상품과 같은 카테고리(같은 종류를 또 권하지 않으려고)
  const baseCategories = new Set(bases.map((product) => product.category));
  const limit = input.limit ?? 4;

  // 걸러 내기 → 점수 매기기 → 정렬 → 앞에서 limit개. 배열 메서드를 이어 쓰면 단계가 그대로 읽힌다.
  return (
    catalog
      // 기준 상품 자신과 품절 상품은 뺀다.
      .filter((product) => !basedOn.has(product.slug) && product.stock > 0)
      // 예산이 있으면 할인가가 예산 안인 것만
      .filter((product) => input.budget === undefined || salePrice(product) <= input.budget)
      // 카테고리를 골랐으면 그 안에서만. `?.length`는 값이 없거나 빈 배열이면 "고르지 않음"으로 본다.
      .filter((product) => !input.categories?.length || input.categories.includes(product.category))
      .map((product) => {
        let score = 0;
        const reasons: Recommendation["reasons"] = [];
        // 어울리는 카테고리이고 기준과 같은 카테고리가 아니면 +4
        if (pairCategories.has(product.category) && !baseCategories.has(product.category)) {
          score += 4;
          reasons.push("pairs");
        }
        // 자리가 맞으면 +3
        if (input.occasion && product.occasions.includes(input.occasion)) {
          score += 3;
          reasons.push("occasion");
        }
        // 스타일이 하나 맞을 때마다 +2
        const styleHits = product.styles.filter((style) => input.styles?.includes(style)).length;
        if (styleHits > 0) {
          score += styleHits * 2;
          reasons.push("style");
        }
        // 20% 이상 할인이면 "할인 중" 이유를 붙이고, 할인율 10%마다 0.5점
        if (product.discountRate >= 20) reasons.push("deal");
        score += (product.discountRate / 10) * 0.5;
        return { product, score, reasons };
      })
      // 점수가 높은 순, 같으면 이름순(늘 같은 순서가 나와 서버와 브라우저의 결과가 같다)
      .sort((a, b) => b.score - a.score || a.product.slug.localeCompare(b.product.slug))
      .slice(0, limit)
  );
}
