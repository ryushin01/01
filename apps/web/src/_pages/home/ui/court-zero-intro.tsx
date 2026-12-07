"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import styles from "./court-zero.module.css";

export const INTRO_STORAGE_KEY = "zero1-intro";
export const INTRO_DONE_EVENT = "zero1:intro-done";
/** 자동으로 메인으로 넘어가기까지(밀리초): 원이 그려지고 START가 나온 뒤 */
const AUTO_EXIT_MS = 4200;
/** 조각이 흩어지는 시간(밀리초) */
const EXIT_MS = 950;

/** head 앞에서 먼저 돌아 첫 방문인지·동작 줄이기인지를 data-intro에 적는다(깜빡임 방지). */
export const INTRO_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var seen=sessionStorage.getItem("${INTRO_STORAGE_KEY}");var rm=window.matchMedia("(prefers-reduced-motion: reduce)").matches;d.setAttribute("data-intro",seen||rm?"done":"play");}catch(e){document.documentElement.setAttribute("data-intro","done");}})();`;

interface Props {
  label: string;
  start: string;
  skip: string;
  about: string;
}

const BLOCKS = Array.from({ length: 48 }, (_, index) => index);

/** 0~47을 고르게 섞은 순서(서버·클라이언트가 같아야 해서 난수를 쓰지 않는다) */
function delayOf(index: number): string {
  return `${(((index * 29) % 48) * 0.015).toFixed(3)}s`;
}

/**
 * 첫 방문 인트로(COURT ZERO). 약 4초 연출 뒤 조각이 흩어지며 메인이 드러난다.
 * START·건너뛰기·Escape로 바로 넘어갈 수 있고, 본문은 그동안 inert다.
 */
export function CourtZeroIntro({ label, start, skip, about }: Props) {
  const [active, setActive] = useState(true);
  const [exiting, setExiting] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const overlayRef = useRef<HTMLDivElement>(null);

  // 인트로를 끝낸다: 타이머를 멈추고, 스크롤·본문을 풀고, "봤음"을 적고, 메인에 알린다.
  const finish = () => {
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
    const html = document.documentElement;
    html.style.overflow = "";
    document.querySelector("[data-home-page]")?.removeAttribute("inert");
    try {
      sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // 저장소를 못 쓰는 환경이면 다음 방문에도 인트로가 나온다.
    }
    html.setAttribute("data-intro", "done");
    setActive(false);
    window.dispatchEvent(new Event(INTRO_DONE_EVENT));
  };

  // 조각이 흩어지는 연출을 시작하고, 연출이 끝나면 finish로 마무리한다.
  const beginExit = () => {
    setExiting(true);
    timers.current.push(setTimeout(finish, EXIT_MS));
  };

  // 이펙트 안(타이머·키보드 리스너)에서 부를 창구. useEffectEvent로 감싸면 이펙트의 의존성 배열에
  // 넣지 않아도 늘 최신 함수가 불린다(예전에는 useCallback으로 함수를 고정해 의존성에 넣었다).
  const onAutoExit = useEffectEvent(beginExit);
  const onEscape = useEffectEvent(finish);

  useEffect(() => {
    const html = document.documentElement;
    if (html.getAttribute("data-intro") !== "play") {
      // 이미 봤거나 동작 줄이기이거나, 주소 이동으로 들어온 경우
      html.setAttribute("data-intro", "done");
      setActive(false);
      window.dispatchEvent(new Event(INTRO_DONE_EVENT));
      return;
    }
    html.style.overflow = "hidden";
    document.querySelector("[data-home-page]")?.setAttribute("inert", "");
    overlayRef.current?.focus({ preventScroll: true });
    timers.current.push(setTimeout(onAutoExit, AUTO_EXIT_MS));
    const listeners = new AbortController();
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") onEscape();
      },
      { signal: listeners.signal },
    );
    return () => {
      listeners.abort();
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
      html.style.overflow = "";
      document.querySelector("[data-home-page]")?.removeAttribute("inert");
    };
  }, []);

  const goAbout = () => {
    finish();
    requestAnimationFrame(() => {
      const target = document.getElementById("about");
      if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY });
    });
  };

  if (!active) return null;

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      className={`${styles.overlay} ${exiting ? styles.exiting : ""}`}
      data-intro-overlay=""
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div className={styles.blocks} aria-hidden="true">
        {BLOCKS.map((index) => (
          <div key={index} className={styles.block} style={{ animationDelay: delayOf(index) }} />
        ))}
      </div>
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.floor} />
      </div>
      <div className={styles.stage}>
        <div className={styles.logo}>
          <Image src="/brand/logo.svg" alt="" width={36} height={36} priority />
        </div>
        <div className={styles.rings}>
          <svg
            className={styles.svg}
            viewBox="-200 -200 400 400"
            aria-hidden="true"
            focusable="false"
          >
            <g className={styles.hatch}>
              <circle className={styles.hatchLine} r="186" pathLength="1170" />
            </g>
            <circle className={styles.thin} r="172" />
            <g className={styles.arcs160}>
              <circle r="160" pathLength="1005" />
            </g>
            <circle className={styles.white} r="150" pathLength="1" />
            <g className={styles.thick}>
              <circle r="138" pathLength="867" />
            </g>
            <circle className={styles.line122} r="122" />
            <g className={styles.inner}>
              <circle r="112" pathLength="703.7" />
            </g>
          </svg>
          <div className={styles.crossLine} aria-hidden="true" />
          <span className={`${styles.dash} ${styles.dashTop}`} aria-hidden="true" />
          <span className={`${styles.dash} ${styles.dashBottom}`} aria-hidden="true" />
          <div className={styles.title}>
            <h1>
              <span>COURT</span>
              <span>ZERO</span>
            </h1>
          </div>
        </div>
        <button type="button" className={styles.start} onClick={beginExit}>
          <svg
            className={styles.startFrame}
            viewBox="0 0 200 44"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M14 1 H186 L199 22 L186 43 H14 L1 22 Z" />
          </svg>
          {start}
        </button>
        <div className={styles.links}>
          <button type="button" className={styles.link} onClick={finish}>
            {skip}
          </button>
          <button type="button" className={styles.link} onClick={goAbout}>
            {about}
          </button>
        </div>
      </div>
    </div>
  );
}
