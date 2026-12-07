"use client";

import { useSearchParams } from "next/navigation";
import { type Category, parseSort } from "@/entities/product";
import { parsePriceRange, parseStyle } from "../model/filter";
import { CategoryListing } from "./category-listing";

/**
 * 정적 데모용: 브라우저 주소의 ?sort=·?price=·?style=로 정렬하고 거른다(서버 모드는 서버가 searchParams로 한다).
 * useSearchParams는 브라우저 주소를 읽는 훅이라 이 파일은 클라이언트 컴포넌트다.
 */
export function SearchCategoryListing({ category }: { category: Category }) {
  const params = useSearchParams();
  return (
    <CategoryListing
      category={category}
      sort={parseSort(params.get("sort") ?? undefined)}
      price={parsePriceRange(params.get("price"))}
      style={parseStyle(params.get("style"))}
    />
  );
}
