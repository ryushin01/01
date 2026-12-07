"use client";

/**
 * 최근 본 상품 스토어. 상품 상세 화면에서만 쓰므로 이 페이지 슬라이스에 둔다. 상품 상세를 열 때마다 그 상품을 맨 앞에 두고 8개까지만 남긴다(키 `01-recent`).
 */
import { createSlugListStore, useSlugList } from "@/shared/lib/storage";

export const RECENT_STORAGE_KEY = "01-recent";

const store = createSlugListStore(RECENT_STORAGE_KEY, 8);

export const recentActions = {
  /** 방금 본 상품을 맨 앞으로 */
  view: store.touch,
  clear: store.clear,
};

/**
 * 최근 본 상품의 slug 목록(방금 본 것이 앞). 서버 렌더와 마운트 전에는 빈 목록이다.
 */
export function useRecentlyViewed(): readonly string[] {
  return useSlugList(store);
}
