import { PRODUCTS } from "./products";
import type { Category, Product } from "./schema";

/** 할인가. 100원 단위로 내린다. */
export function salePrice(product: Pick<Product, "price" | "discountRate">): number {
  return Math.floor((product.price * (100 - product.discountRate)) / 100 / 100) * 100;
}

export function findProduct(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

export function productsIn(category: Category): Product[] {
  return PRODUCTS.filter((product) => product.category === category);
}

/** 이벤트 목록: 할인 중인 상품만, 할인율이 큰 순서 */
export function discountedIn(category: Category): Product[] {
  return productsIn(category)
    .filter((product) => product.discountRate > 0)
    .sort((a, b) => b.discountRate - a.discountRate || a.slug.localeCompare(b.slug));
}

export interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
}

/** 1부터 세는 페이지. 범위를 벗어나면 가장 가까운 페이지로 맞춘다. */
export function paginate<T>(items: readonly T[], page: number, perPage: number): Page<T> {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const start = (current - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    page: current,
    totalPages,
    total: items.length,
  };
}

export function formatKrw(value: number, locale: "ko" | "en" = "ko"): string {
  return new Intl.NumberFormat(locale === "ko" ? "ko-KR" : "en-US", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0,
  }).format(value);
}
