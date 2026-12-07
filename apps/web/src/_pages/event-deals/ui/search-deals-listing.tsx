"use client";

import { useSearchParams } from "next/navigation";
import type { Category } from "@/entities/product";
import { DealsListing, parsePage } from "./deals-listing";

/**
 * 정적 데모용: 브라우저 주소의 ?page=로 쪽을 고른다(서버 모드는 서버가 searchParams로 고른다).
 */
export function SearchDealsListing({ category }: { category: Category }) {
  return <DealsListing category={category} requested={parsePage(useSearchParams().get("page"))} />;
}
