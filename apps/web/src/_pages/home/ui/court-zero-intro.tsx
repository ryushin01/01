"use client";

/**
 * 첫 방문 인트로 COURT ZERO. 메인 화면 위를 덮는 대화상자로 뜨고, 약 4초 뒤 48개 조각이 흩어지며 메인이 드러난다.
 * 움직임은 모두 CSS(court-zero.module.css)가 맡고, 이 파일은 "언제 시작하고 언제 끝낼지"만 정한다.
 */
import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import styles from "./court-zero.module.css";

// 같은 탭에서 한 번만 보이게 "봤음"을 적는 sessionStorage 키와, 인트로가 끝났음을 메인 연출(HomeMotion)에 알리는 이벤트 이름
export const INTRO_STORAGE_KEY = "zero1-intro";
export const INTRO_DONE_EVENT = "zero1:intro-done";
// 자동으로 메인으로 넘어가기까지의 시간(ms): 원이 다 그려지고 START가 나온 뒤
const AUTO_EXIT_MS = 4200;
// 조각이 흩어지는 시간(ms). CSS의 애니메이션 길이와 맞춘 값이다.
const EXIT_MS = 950;

// React가 뜨기 전에 먼저 도는 아주 작은 스크립트(문자열). 첫 방문인지·동작 줄이기인지를 <html data-intro>에 적는다.
// CSS가 이 속성을 보고 인트로를 보일지 정하므로, 재방문 때 인트로가 잠깐 보였다 사라지는 깜빡임이 없다.
// 저장소를 못 쓰는 환경(try가 실패)에서는 인트로를 건너뛴다.
// Escape도 여기서 먼저 받는다: 인트로는 서버가 그린 HTML로 바로 보이지만 React의 키보드 리스너는 하이드레이션 뒤에야 걸린다.
// 그 사이에 누른 Escape가 무시되지 않도록 data-intro를 done으로 바꿔 두면, CSS가 인트로를 숨기고 React는 붙은 뒤 "이미 끝남"으로 처리한다.
export const INTRO_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var seen=sessionStorage.getItem("${INTRO_STORAGE_KEY}");var rm=window.matchMedia("(prefers-reduced-motion: reduce)").matches;d.setAttribute("data-intro",seen||rm?"done":"play");document.addEventListener("keydown",function(e){if(e.key==="Escape"&&d.getAttribute("data-intro")==="play"){d.setAttribute("data-intro","done");try{sessionStorage.setItem("${INTRO_STORAGE_KEY}","1");}catch(_){}}});}catch(e){document.documentElement.setAttribute("data-intro","done");}})();`;

// 화면 문구(서버 컴포넌트가 번역해서 넘긴다)
interface Props {
  label: string;
  start: string;
  skip: string;
  about: string;
}

// 화면을 덮는 조각 48개의 번호
const BLOCKS = Array.from({ length: 48 }, (_, index) => index);

/**
 * 조각마다 흩어지기 시작하는 시차. 0~47을 고르게 섞은 순서를 수식으로 만든다
 * (서버 HTML과 브라우저 결과가 같아야 해서 Math.random을 쓰지 않는다. 29와 48은 서로소라 겹치지 않고 한 바퀴 돈다).
 */
function delayOf(index: number): string {
  return `${(((index * 29) % 48) * 0.015).toFixed(3)}s`;
}

/**
 * START·건너뛰기·Escape로 바로 넘어갈 수 있고, 인트로가 떠 있는 동안 뒤의 본문은 inert(누를 수도 읽을 수도 없는 상태)다.
 */
export function CourtZeroIntro({ label, start, skip, about }: Props) {
  // active: 인트로를 그릴지, exiting: 흩어지는 중인지(CSS 클래스가 바뀐다)
  const [active, setActive] = useState(true);
  const [exiting, setExiting] = useState(false);
  // 걸어 둔 타이머들과 대화상자 요소. 화면을 다시 그릴 필요가 없는 값이라 ref에 둔다.
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const overlayRef = useRef<HTMLDivElement>(null);

  // 인트로를 끝낸다: 타이머 취소 → 스크롤 잠금 해제 → 본문 inert 해제 → "봤음" 기록 → 메인 연출에 알림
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

  // 흩어지는 연출을 시작하고, 연출이 끝나는 시각에 finish를 예약한다.
  const beginExit = () => {
    setExiting(true);
    timers.current.push(setTimeout(finish, EXIT_MS));
  };

  // 이펙트 안의 타이머·키보드 리스너가 부를 창구.
  // useEffectEvent로 감싼 함수는 이펙트의 의존성 배열에 넣지 않아도 되고, 불릴 때 늘 최신 함수가 실행된다.
  // (예전에는 useCallback으로 함수를 고정해 의존성에 넣어야 했다.)
  const onAutoExit = useEffectEvent(beginExit);
  const onEscape = useEffectEvent(finish);

  // 마운트할 때 한 번: 인트로를 시작하거나(첫 방문), 바로 끝난 것으로 처리한다.
  useEffect(() => {
    const html = document.documentElement;
    if (html.getAttribute("data-intro") !== "play") {
      // 이미 봤거나 동작 줄이기이거나, 다른 화면에서 링크로 들어온 경우: 인트로 없이 메인 연출만 시작하게 알린다.
      html.setAttribute("data-intro", "done");
      setActive(false);
      window.dispatchEvent(new Event(INTRO_DONE_EVENT));
      return;
    }
    // 인트로 동안: 스크롤을 막고, 본문을 inert로 만들고, 초점을 대화상자로 옮긴다(키보드 사용자가 뒤의 본문으로 빠지지 않게).
    html.style.overflow = "hidden";
    document.querySelector("[data-home-page]")?.setAttribute("inert", "");
    overlayRef.current?.focus({ preventScroll: true });
    timers.current.push(setTimeout(onAutoExit, AUTO_EXIT_MS));
    // Escape로 닫기. signal을 넘겨 두면 정리할 때 abort() 한 번으로 리스너가 떼어진다.
    const listeners = new AbortController();
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") onEscape();
      },
      { signal: listeners.signal },
    );
    // 정리(화면을 떠날 때): 리스너·타이머를 없애고 스크롤과 본문을 원래대로
    return () => {
      listeners.abort();
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
      html.style.overflow = "";
      document.querySelector("[data-home-page]")?.removeAttribute("inert");
    };
  }, []);

  /**
   * "01 소개": 인트로를 끝내고 메인의 소개 구역으로 내려간다. 메인이 그려진 다음 프레임에 위치를 잰다.
   */
  const goAbout = () => {
    finish();
    requestAnimationFrame(() => {
      const target = document.getElementById("about");
      if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY });
    });
  };

  if (!active) return null;

  return (
    // role="dialog" + aria-modal + 이름: 스크린 리더에 "01 시작 화면" 대화상자라고 알린다. tabIndex={-1}은 코드로 초점을 줄 수 있게 한다.
    <div
      ref={overlayRef}
      tabIndex={-1}
      className={`${styles.overlay} ${exiting ? styles.exiting : ""}`}
      data-intro-overlay=""
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      {/* 화면을 덮는 조각 48개(장식). 끝날 때 조각마다 다른 시차로 흩어진다. */}
      <div className={styles.blocks} aria-hidden="true">
        {BLOCKS.map((index) => (
          <div key={index} className={styles.block} style={{ animationDelay: delayOf(index) }} />
        ))}
      </div>
      {/* 바닥 격자(원근감이 있는 배경) */}
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.floor} />
      </div>
      <div className={styles.stage}>
        <div className={styles.logo}>
          <Image src="/brand/logo.svg" alt="" width={36} height={36} priority />
        </div>
        {/* 겹겹의 붉은 원 HUD. 원마다 CSS가 선을 그려 나가는 애니메이션을 건다(pathLength로 선 길이를 정해 둔다). */}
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
        {/* START: 육각 테두리(SVG) 안의 버튼. 누르면 흩어지는 연출 뒤 메인으로 */}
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
        {/* 건너뛰기(연출 없이 바로)와 01 소개 */}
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
