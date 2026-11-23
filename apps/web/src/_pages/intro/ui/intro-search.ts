import type { Category } from "@/entities/product";

export interface SearchItem {
  slug: string;
  category: Category;
  name: { ko: string; en: string };
}

const MAX_RESULTS = 6;

/** 상품 이름(한국어·영어)이나 카테고리 이름에 검색어가 들어 있는 상품을 최대 6개 돌려준다 */
export function searchItems(
  items: readonly SearchItem[],
  query: string,
  categoryLabel: (category: Category) => string,
): SearchItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return items
    .filter((item) =>
      [item.name.ko, item.name.en, categoryLabel(item.category)].some((text) =>
        text.toLowerCase().includes(needle),
      ),
    )
    .slice(0, MAX_RESULTS);
}
