"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * CSS 미디어 쿼리가 지금 맞는지. 조건이 바뀌면(창 크기, 시스템 설정) 다시 그린다.
 * 서버 렌더와 하이드레이션 첫 그림에서는 false다(서버는 브라우저 조건을 모른다).
 */
export function useMediaQuery(query: string): boolean {
  // 구독 함수가 렌더마다 새로 만들어지면 React가 매번 다시 구독하므로 query가 같으면 같은 함수를 쓴다.
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
