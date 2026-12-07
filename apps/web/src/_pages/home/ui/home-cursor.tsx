"use client";

/**
 * 메인 화면의 따라다니는 사각 커서(데스크톱·마우스 전용 장식).
 */
import { useMediaQuery } from "@/shared/lib";
import styles from "./home.module.css";

// 이 요소 위에 올라가면 커서가 커진다.
const HOVER_SELECTOR = "a, button, [role='button']";
/** 커서를 켜는 조건: 마우스가 있는 넓은 화면이고 "동작 줄이기"가 꺼져 있을 때 */
const CURSOR_QUERY =
  "(hover: hover) and (pointer: fine) and (min-width: 1001px) and (prefers-reduced-motion: no-preference)";

/**
 * 커서 요소가 화면에 붙어 있는 동안 마우스를 따라 움직인다.
 * ref 콜백이 돌려준 함수는 요소가 떼어질 때 React가 불러 준다(React 19의 ref 정리 함수).
 */
function followMouse(element: HTMLDivElement): () => void {
  // 마우스 위치(x, y), 지금 기울기(skew)와 목표 기울기(tSkew)
  const state = { x: -100, y: -100, skewX: 0, skewY: 0, tSkewX: 0, tSkewY: 0 };
  const hoverClass = styles.cursorHover ?? "";
  const listeners = new AbortController();
  const { signal } = listeners;
  document.addEventListener(
    "mousemove",
    (event) => {
      // 움직인 거리에 비례해 목표 기울기를 정한다(최대 35도). 빨리 움직일수록 그 방향으로 기운다.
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
        // 링크·버튼 위에 올라가면 커지는 클래스를 붙이고, 벗어나면 뗀다(이벤트 위임: document 하나에서 모두 처리).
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
    // 프레임마다: 기울기를 목표로 8%씩 다가가게 하고 목표는 서서히 0으로 줄인다. 사각형 가운데가 마우스 끝에 오게 절반만큼 뺀다.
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
