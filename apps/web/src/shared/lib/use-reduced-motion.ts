"use client";

import { useMediaQuery } from "./use-media-query";

/**
 * 사용자가 운영체제에서 "동작 줄이기"를 켰는지. 서버 렌더에서는 false.
 * 켜져 있으면 3D 회전·타자 연출 같은 움직임을 멈추거나 완성된 모습만 보여 준다(멀미·주의 분산을 겪는 사용자를 위한 접근성 기준).
 */
export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
