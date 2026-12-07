"use client";

import { useMediaQuery } from "./use-media-query";

/** 사용자가 "동작 줄이기"를 켰는지. 서버 렌더에서는 false */
export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
