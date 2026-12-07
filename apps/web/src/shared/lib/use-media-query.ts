"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * CSS 미디어 쿼리가 지금 맞는지 알려 주는 훅. 조건이 바뀌면(창 크기, 시스템 설정) 화면을 다시 그린다.
 *
 * useSyncExternalStore는 React 밖에 있는 값(여기서는 브라우저의 matchMedia)을 안전하게 읽는 훅이다. 인자는 셋:
 * 1) subscribe: 값이 바뀌면 알려 달라고 등록하는 함수(등록을 푸는 함수를 돌려준다)
 * 2) 지금 값을 읽는 함수(브라우저)  3) 서버에서 쓸 값
 * 서버는 브라우저 조건을 모르므로 false다. useState + useEffect로 직접 만들 때보다 짧고, 값이 바뀌는 순간을 놓치지 않는다.
 */
export function useMediaQuery(query: string): boolean {
  // 구독 함수가 렌더마다 새로 만들어지면 React가 매번 다시 구독하므로, query가 같으면 같은 함수를 쓴다(useCallback).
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
