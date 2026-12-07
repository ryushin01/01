"use client";

import { useMediaQuery } from "@/shared/lib";
import styles from "./home.module.css";

const HOVER_SELECTOR = "a, button, [role='button']";
/** 커서를 켜는 조건: 마우스가 있는 넓은 화면이고 "동작 줄이기"가 꺼져 있을 때 */
const CURSOR_QUERY =
  "(hover: hover) and (pointer: fine) and (min-width: 1001px) and (prefers-reduced-motion: no-preference)";

/**
 * 커서 요소가 화면에 붙어 있는 동안 마우스를 따라 움직인다.
 * ref 콜백이 돌려준 함수는 요소가 떼어질 때 React가 불러 준다(React 19의 ref 정리 함수).
 */
function followMouse(element: HTMLDivElement): () => void {
  const state = { x: -100, y: -100, skewX: 0, skewY: 0, tSkewX: 0, tSkewY: 0 };
  const hoverClass = styles.cursorHover ?? "";
  const listeners = new AbortController();
  const { signal } = listeners;
  document.addEventListener(
    "mousemove",
    (event) => {
      state.tSkewX = Math.max(-35, Math.min(35, 1.5 * (event.clientX - state.x)));
      state.tSkewY = Math.max(-35, Math.min(35, 1.5 * (event.clientY - state.y)));
      state.x = event.clientX;
      state.y = event.clientY;
    },
    { signal },
  );
  document.addEventListener(
    "mouseover",
    (event) => {
      if (event.target instanceof Element && event.target.closest(HOVER_SELECTOR)) {
        element.classList.add(hoverClass);
      }
    },
    { signal },
  );
  document.addEventListener(
    "mouseout",
    (event) => {
      const next = event.relatedTarget;
      if (!(next instanceof Element && next.closest(HOVER_SELECTOR))) {
        element.classList.remove(hoverClass);
      }
    },
    { signal },
  );
  let frame = requestAnimationFrame(function tick() {
    state.skewX += (state.tSkewX - state.skewX) * 0.08;
    state.skewY += (state.tSkewY - state.skewY) * 0.08;
    state.tSkewX *= 0.95;
    state.tSkewY *= 0.95;
    const half = element.classList.contains(hoverClass) ? 20 : 8;
    element.style.transform = `translate(${state.x - half}px, ${state.y - half}px) skew(${state.skewX}deg, ${state.skewY}deg)`;
    frame = requestAnimationFrame(tick);
  });
  return () => {
    cancelAnimationFrame(frame);
    listeners.abort();
  };
}

/** 마우스를 따라다니는 사각 커서. 링크 위에서는 커지고 움직임 방향으로 살짝 기운다(데스크톱·마우스 전용). */
export function HomeCursor() {
  const enabled = useMediaQuery(CURSOR_QUERY);
  // 조건이 맞을 때만 요소를 그린다. 요소가 붙을 때 followMouse가 시작되고, 떼어질 때 스스로 정리된다.
  if (!enabled) return null;
  return (
    <div
      ref={followMouse}
      className={`${styles.cursor} ${styles.cursorActive}`}
      aria-hidden="true"
    />
  );
}
