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

export type ProductSort = "popular" | "price-asc" | "price-desc" | "discount";

export function sortProducts(products: readonly Product[], sort: ProductSort): Product[] {
  const list = [...products];
  switch (sort) {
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

export function parseSort(value: string | undefined): ProductSort {
  return value === "price-asc" || value === "price-desc" || value === "discount"
    ? value
    : "popular";
}

export function parseCategory(value: string): Category | null {
  const parsed = categorySchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** 카테고리별 할인 요약(이벤트 행성 HUD, 쇼핑몰 지도) */
export function categorySummary(category: Category) {
  const items = productsIn(category);
  const deals = items.filter((item) => item.discountRate > 0);
  return {
    category,
    count: items.length,
    dealCount: deals.length,
    maxDiscount: Math.max(0, ...deals.map((item) => item.discountRate)),
  };
}
