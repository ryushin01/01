/**
 * 상품 검색. 상품이 48개뿐이라 서버 없이 브라우저에서 바로 찾는다(공개 데모와 오프라인에서도 똑같이 동작한다).
 * 검색 화면에서만 쓰므로 이 페이지 슬라이스에 둔다.
 */
import type { Product } from "@01/catalog";

// 검색어는 60자까지만 본다(주소에 아주 긴 글을 넣어도 계산이 길어지지 않게).
export const SEARCH_MAX_LENGTH = 60;

/**
 * 검색어를 낱말로 나눈다. 앞뒤 공백을 떼고 소문자로 바꾼 뒤 공백으로 자른다. "  Navy  슈트 " → ["navy", "슈트"]
 */
export function searchTerms(query: string): string[] {
  return query.slice(0, SEARCH_MAX_LENGTH).toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * 검색어의 모든 낱말이 들어 있는 상품을 찾는다. 이름·설명·소재(한국어·영어 모두), 카테고리, 스타일에서 찾는다.
 * `categoryLabel`은 카테고리의 화면 이름("슈트")을 돌려주는 함수다. "슈트"로 찾으면 이름에 그 말이 없어도 슈트가 나오게 한다.
 * 검색어가 비어 있으면 빈 목록을 돌려준다(전체 목록은 카테고리 화면의 몫).
 */
export function searchProducts(
  products: readonly Product[],
  query: string,
  categoryLabel: (category: Product["category"]) => string = (category) => category,
): Product[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  return products.filter((product) => {
    // 찾을 글을 한 줄로 이어 붙인다.
    const text = [
      product.name.ko,
      product.name.en,
      product.summary.ko,
      product.summary.en,
      product.material.ko,
      product.material.en,
      product.category,
      categoryLabel(product.category),
      ...product.styles,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}
