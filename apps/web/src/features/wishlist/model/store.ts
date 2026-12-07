"use client";

/**
 * 찜 목록 스토어. 상품 slug를 브라우저 저장소(키 `01-wishlist`)에 최대 100개까지 둔다.
 * 로그인하지 않아도 쓸 수 있고 서버에는 보내지 않는다(이 브라우저에서만 보인다).
 */
import { createSlugListStore, useSlugList } from "@/shared/lib/storage";

export const WISHLIST_STORAGE_KEY = "01-wishlist";

const store = createSlugListStore(WISHLIST_STORAGE_KEY, 100);

export const wishlistActions = {
  /** 찜했으면 빼고, 아니면 넣는다. */
  toggle: store.toggle,
  clear: store.clear,
};

/**
 * 찜한 상품의 slug 목록(최근에 찜한 것이 앞). 서버 렌더와 마운트 전에는 빈 목록이다.
 */
export function useWishlist(): readonly string[] {
  return useSlugList(store);
}
