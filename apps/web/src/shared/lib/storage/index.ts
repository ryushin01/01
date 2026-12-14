/**
 * 브라우저 저장소(localStorage)에 두는 작은 스토어. 찜·최근 본 상품이 쓰고, 저장소 동기화(createStorageSync)는 장바구니도 쓴다.
 * `@/shared/lib`과 입구를 나눈 까닭: 그쪽은 거의 모든 화면이 가져오므로, 여기에 두면 쓰지 않는 화면의 번들에도 딸려 간다.
 */
export { createSlugListStore, type SlugListStore, useSlugList } from "./slug-list-store";
export { createStorageSync, type StorageSyncOptions } from "./storage-sync";
