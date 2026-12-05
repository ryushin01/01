"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./home.module.css";

const HOVER_SELECTOR = "a, button, [role='button']";

/** 마우스를 따라다니는 사각 커서. 링크 위에서는 커지고 움직임 방향으로 살짝 기운다(데스크톱·마우스 전용). */
export function HomeCursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (min-width: 1001px) and (prefers-reduced-motion: no-preference)",
    );
    setEnabled(query.matches);
    const onChange = () => setEnabled(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return;
    const state = { x: -100, y: -100, skewX: 0, skewY: 0, tSkewX: 0, tSkewY: 0 };
    const onMove = (event: MouseEvent) => {
      state.tSkewX = Math.max(-35, Math.min(35, 1.5 * (event.clientX - state.x)));
      state.tSkewY = Math.max(-35, Math.min(35, 1.5 * (event.clientY - state.y)));
      state.x = event.clientX;
      state.y = event.clientY;
    };
    const hoverClass = styles.cursorHover ?? "";
    const onOver = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest(HOVER_SELECTOR)) {
        element.classList.add(hoverClass);
      }
    };
    const onOut = (event: MouseEvent) => {
      const next = event.relatedTarget;
      if (!(next instanceof Element && next.closest(HOVER_SELECTOR))) {
        element.classList.remove(hoverClass);
      }
    };
    let frame = requestAnimationFrame(function tick() {
      state.skewX += (state.tSkewX - state.skewX) * 0.08;
      state.skewY += (state.tSkewY - state.skewY) * 0.08;
      state.tSkewX *= 0.95;
      state.tSkewY *= 0.95;
      const half = element.classList.contains(hoverClass) ? 20 : 8;
      element.style.transform = `translate(${state.x - half}px, ${state.y - half}px) skew(${state.skewX}deg, ${state.skewY}deg)`;
      frame = requestAnimationFrame(tick);
    });
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseover", onOver);
    document.addEventListener("mouseout", onOut);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseout", onOut);
    };
  }, [enabled]);

  return (
    <div
      ref={ref}
      className={`${styles.cursor} ${enabled ? styles.cursorActive : ""}`}
      aria-hidden="true"
    />
  );
}
