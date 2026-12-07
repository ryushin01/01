/**
 * 상품 모델. @01/catalog의 것을 다시 내보내고(화면이 패키지 이름을 몰라도 되게), 웹 전용 도우미를 더한다.
 */
import {
  CATEGORIES,
  type Category,
  categorySchema,
  findProduct,
  formatKrw,
  PRODUCTS,
  type Product,
  productImagePath,
  productsIn,
  salePrice,
} from "@01/catalog";

export type { Category, Product };
export {
  CATEGORIES,
  categorySchema,
  findProduct,
  formatKrw,
  PRODUCTS,
  productImagePath,
  productsIn,
  salePrice,
};

/**
 * 상품 그림의 화면 전환 이름. 목록의 카드와 상세 화면의 큰 그림이 같은 이름을 쓰면
 * 화면이 바뀔 때 브라우저가 "같은 그림"으로 보고 자리·크기를 이어 준다(<ViewTransition name>).
 */
export function productImageTransitionName(slug: string): string {
  return `product-image-${slug}`;
}

/**
 * 카테고리 이름의 화면 전환 이름. 메인의 카테고리 카드 제목과 카테고리 화면의 제목(h1)이 같은 이름을 써서,
 * 카드를 누르면 제목이 그 자리에서 커지며 다음 화면의 제목이 된다.
 */
export function categoryTitleTransitionName(category: Category): string {
  return `category-title-${category}`;
}

/**
 * 할인 제목의 화면 전환 이름. 이벤트 화면의 행성 목록 제목과 할인 목록 배너의 제목(h1)이 같은 이름을 쓴다.
 */
export function dealTitleTransitionName(category: Category): string {
  return `deal-title-${category}`;
}

// 목록 정렬 방식: 인기순(목록에 적힌 순서) · 낮은 가격순 · 높은 가격순 · 할인율순
/**
 * 지금 재고. 관리자가 고친 값(overrides)이 있으면 그것을, 없으면 코드에 적힌 재고를 쓴다.
 */
export function stockOf(product: Product, overrides: Readonly<Record<string, number>>): number {
  return overrides[product.slug] ?? product.stock;
}

export type ProductSort = "popular" | "price-asc" | "price-desc" | "discount";

/**
 * 상품을 정렬한 새 배열을 돌려준다. sort는 원본을 바꾸므로 먼저 복사한다(`[...products]`).
 */
export function sortProducts(products: readonly Product[], sort: ProductSort): Product[] {
  const list = [...products];
  switch (sort) {
    // 가격 비교는 정가가 아니라 할인가로 한다(손님이 실제로 내는 돈).
    case "price-asc":
      return list.sort((a, b) => salePrice(a) - salePrice(b));
    case "price-desc":
      return list.sort((a, b) => salePrice(b) - salePrice(a));
    case "discount":
      return list.sort((a, b) => b.discountRate - a.discountRate);
    default:
      return list;
  }
}

/**
 * 주소의 `?sort=` 값을 정렬 방식으로 바꾼다. 모르는 값이면 인기순.
 */
export function parseSort(value: string | undefined): ProductSort {
  return value === "price-asc" || value === "price-desc" || value === "discount"
    ? value
    : "popular";
}

/**
 * 주소의 카테고리 글자를 검사한다. 여섯 카테고리가 아니면 null(화면이 404를 띄운다).
 */
export function parseCategory(value: string): Category | null {
  const parsed = categorySchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/**
 * 카테고리별 할인 요약(이벤트 행성의 수치, 쇼핑몰 첫 화면): 상품 수, 할인 상품 수, 최대 할인율
 */
export function categorySummary(category: Category) {
  const items = productsIn(category);
  const deals = items.filter((item) => item.discountRate > 0);
  return {
    category,
    count: items.length,
    dealCount: deals.length,
    // Math.max(0, …)의 0은 할인 상품이 하나도 없을 때를 위한 값이다(빈 목록의 max는 -Infinity).
    maxDiscount: Math.max(0, ...deals.map((item) => item.discountRate)),
  };
}
