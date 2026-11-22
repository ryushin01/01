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
