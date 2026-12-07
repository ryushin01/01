"use client";

import { useSearchParams } from "next/navigation";
import { type Category, parseSort } from "@/entities/product";
import { CategoryListing } from "./category-listing";

/**
 * 정적 데모용: 브라우저 주소의 ?sort=로 정렬한다(서버 모드는 서버가 searchParams로 정렬한다).
 * useSearchParams는 브라우저 주소를 읽는 훅이라 이 파일은 클라이언트 컴포넌트다.
 */
export function SearchCategoryListing({ category }: { category: Category }) {
  const sort = parseSort(useSearchParams().get("sort") ?? undefined);
  return <CategoryListing category={category} sort={sort} />;
}
