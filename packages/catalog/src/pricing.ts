/**
 * 가격과 목록을 다루는 순수 함수 모음.
 * "순수 함수"는 같은 입력에 늘 같은 결과를 내고 바깥 값을 바꾸지 않는 함수다. 그래서 테스트하기 쉽고,
 * 서버·브라우저·실시간 서버 어디서 불러도 결과가 같다(결제 금액을 서버가 다시 계산할 때 이 점이 중요하다).
 */
import { PRODUCTS } from "./products";
import type { Category, Product } from "./schema";

/**
 * 할인가. 100원 단위로 내린다.
 * 예: 790,000원 20% 할인 → 632,000원. 안쪽 `/ 100`은 퍼센트 계산, 바깥 `/ 100 … * 100`은 100원 아래를 버리는 계산이다.
 * `Pick<Product, "price" | "discountRate">`는 "Product에서 이 두 칸만 있으면 된다"는 뜻이라 상담 봇의 가벼운 상품 정보도 넘길 수 있다.
 */
export function salePrice(product: Pick<Product, "price" | "discountRate">): number {
  return Math.floor((product.price * (100 - product.discountRate)) / 100 / 100) * 100;
}

/**
 * slug로 상품 하나를 찾는다. 없으면 undefined라, 부르는 쪽이 "없을 때"를 반드시 처리하게 된다.
 */
export function findProduct(
  slug: string,
  catalog: readonly Product[] = PRODUCTS,
): Product | undefined {
  return catalog.find((product) => product.slug === slug);
}

/**
 * 한 카테고리의 상품 전부
 */
export function productsIn(category: Category, catalog: readonly Product[] = PRODUCTS): Product[] {
  return catalog.filter((product) => product.category === category);
}

/**
 * 이벤트 목록: 할인 중인 상품만, 할인율이 큰 순서.
 * `a - b || 다른 비교`는 앞의 결과가 0(같음)일 때만 뒤의 비교를 쓰는 관용구다. 할인율이 같으면 이름순이라 순서가 늘 같다.
 */
export function discountedIn(
  category: Category,
  catalog: readonly Product[] = PRODUCTS,
): Product[] {
  return productsIn(category, catalog)
    .filter((product) => product.discountRate > 0)
    .sort((a, b) => b.discountRate - a.discountRate || a.slug.localeCompare(b.slug));
}

/**
 * 페이지 한 장. `<T>`는 "아무 타입이나 담을 수 있다"는 제네릭이다(상품이든 주문이든).
 */
export interface Page<T> {
  // 이 페이지에 보일 항목
  items: T[];
  // 지금 페이지(1부터)
  page: number;
  totalPages: number;
  // 전체 항목 수
  total: number;
}

/**
 * 목록을 페이지로 나눈다. 페이지는 1부터 세고, 범위를 벗어나면 가장 가까운 페이지로 맞춘다.
 * 주소의 `?page=`는 사용자가 마음대로 바꿀 수 있어 0·음수·글자·너무 큰 수가 올 수 있다.
 */
export function paginate<T>(items: readonly T[], page: number, perPage: number): Page<T> {
  // 항목이 없어도 1쪽은 있다(빈 목록 안내를 보여 주려고).
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  // Math.trunc로 소수점을 버리고, NaN이면(|| 1) 1쪽, 그 뒤 1 이상·마지막 쪽 이하로 가둔다.
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const start = (current - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    page: current,
    totalPages,
    total: items.length,
  };
}

/**
 * 원화 표기. 한국어는 "₩632,000", 영어도 같은 통화를 그 나라 방식으로 쓴다.
 * Intl.NumberFormat은 브라우저와 Node·Bun에 들어 있는 표준 기능이라 라이브러리가 필요 없다.
 */
export function formatKrw(value: number, locale: "ko" | "en" = "ko"): string {
  return new Intl.NumberFormat(locale === "ko" ? "ko-KR" : "en-US", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0,
  }).format(value);
}
