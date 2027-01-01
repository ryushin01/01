"use client";

/**
 * 첫 방문 인트로. 로딩의 원(0)과 3·2·1이 끝나면 달에 선 우주인이 나타나고,
 * 아래로 굴리면 지구 → 구름 아래 도시 → 매장 옥상의 망원경 → 1층 입구를 지나 온라인 스토어(`/shop`)로 들어간다.
 * 3D 장면은 lib/descent가 맡고, 이 파일은 대화상자·진행·글자·들어가고 나가는 시점을 정한다.
 */
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { INTRO_REGION } from "../config/region";
import type { Descent } from "../lib/descent/scene.mjs";
import styles from "./descent-intro.module.css";

// 같은 탭에서 한 번만 보이게 적는 sessionStorage 키, 이 기기에서 본 적이 있는지 적는 localStorage 키, 끝났음을 알리는 이벤트
export const INTRO_STORAGE_KEY = "zero1-intro";
export const INTRO_SEEN_KEY = "zero1-intro-seen";
export const INTRO_DONE_EVENT = "zero1:intro-done";
// 로딩이 아무리 빨라도 3·2·1이 읽히는 시간(초). 다시 온 사람에게는 짧게 보인다.
const COUNT_SECONDS = { play: 3, short: 1.1 } as const;

// React가 뜨기 전에 먼저 도는 스크립트. 처음이면 play, 다른 날 다시 왔으면 short, 이 탭에서 봤거나 동작 줄이기이면 done.
// 그 사이에 누른 Escape도 여기서 받는다(React의 키보드 리스너는 하이드레이션 뒤에야 걸린다).
export const INTRO_BOOT_SCRIPT = `(function(){var d=document.documentElement;try{var seen=sessionStorage.getItem("${INTRO_STORAGE_KEY}");var again=localStorage.getItem("${INTRO_SEEN_KEY}");var rm=window.matchMedia("(prefers-reduced-motion: reduce)").matches;d.setAttribute("data-intro",seen||rm?"done":again?"short":"play");document.addEventListener("keydown",function(e){if(e.key==="Escape"&&d.getAttribute("data-intro")!=="done"){d.setAttribute("data-intro","done");try{sessionStorage.setItem("${INTRO_STORAGE_KEY}","1");localStorage.setItem("${INTRO_SEEN_KEY}","1");}catch(_){}}});}catch(e){d.setAttribute("data-intro","done");}})();`;

// 3D를 그릴 수 없는 기기에서 굴린 만큼 바꿔 보여 주는 그림(장면에서 뽑음)과 그 그림이 가장 또렷한 진행값
const STILLS = [
  { src: "/intro/still-1.webp", at: 0 },
  { src: "/intro/still-2.webp", at: 0.2 },
  { src: "/intro/still-3.webp", at: 0.42 },
  { src: "/intro/still-4.webp", at: 0.68 },
  { src: "/intro/still-5.webp", at: 0.84 },
  { src: "/intro/still-6.webp", at: 0.95 },
] as const;

// 화면 문구(서버 컴포넌트가 번역해서 넘긴다)
interface Props {
  label: string;
  title: string;
  line: string;
  hint: string;
  skip: string;
  place: string;
  route: string;
  source: string;
  enter: string;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
// from에서 to까지 부드럽게 0 → 1
function smooth(from: number, to: number, value: number): number {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/**
 * 그래픽 장치가 장면을 그릴 만한지. 소프트웨어로 흉내 내는 환경이나 데이터 절약 모드에서는 그림으로 대신한다.
 */
function canDraw3d(): boolean {
  if ("connection" in navigator) {
    const { connection } = navigator;
    if (typeof connection === "object" && connection && "saveData" in connection) {
      if (connection.saveData === true) return false;
    }
  }
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!context) return false;
  const info = context.getExtension("WEBGL_debug_renderer_info");
  const name = String(context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER));
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|software|basic render/i.test(name);
}

function remember() {
  try {
    sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    localStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // 저장소를 못 쓰는 환경이면 다음 방문에도 처음처럼 보인다.
  }
}

/**
 * 건너뛰기·Escape로 바로 메인으로 갈 수 있고, 떠 있는 동안 뒤의 본문은 inert다.
 */
export function DescentIntro(text: Props) {
  const router = useRouter();
  const [active, setActive] = useState(true);
  const [open, setOpen] = useState(false);
  const [stills, setStills] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

  // 인트로를 걷고 메인을 쓰게 한다.
  const finish = () => {
    const html = document.documentElement;
    html.style.overflow = "";
    document.querySelector("[data-home-page]")?.removeAttribute("inert");
    remember();
    html.setAttribute("data-intro", "done");
    setActive(false);
    window.dispatchEvent(new Event(INTRO_DONE_EVENT));
  };
  // 매장 안까지 들어갔으면 메인을 거치지 않고 스토어로 간다. 화면이 바뀔 때까지 흰 장면이 덮고 있다.
  const enterShop = () => {
    remember();
    document.documentElement.style.overflow = "";
    router.push("/shop");
  };

  const onEscape = useEffectEvent(finish);
  const onShortEnd = useEffectEvent(finish);
  const onArrive = useEffectEvent(enterShop);

  useEffect(() => {
    const html = document.documentElement;
    const mode = html.getAttribute("data-intro");
    const overlay = overlayRef.current;
    const canvas = canvasRef.current;
    if ((mode !== "play" && mode !== "short") || !overlay || !canvas) {
      html.setAttribute("data-intro", "done");
      setActive(false);
      window.dispatchEvent(new Event(INTRO_DONE_EVENT));
      return;
    }
    html.style.overflow = "hidden";
    document.querySelector("[data-home-page]")?.setAttribute("inert", "");
    overlay.focus({ preventScroll: true });
    const listeners = new AbortController();
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") onEscape();
      },
      { signal: listeners.signal },
    );

    let gone = false;
    let scene: Descent | undefined;
    // 실제로 받은 만큼(0~1). 다시 온 사람은 장면을 받지 않는다.
    let loaded = mode === "short" ? 1 : 0;
    const showStills = () => {
      if (gone) return;
      setStills(true);
      loaded = 1;
    };
    if (mode === "play") {
      if (canDraw3d()) {
        import("../lib/descent/scene.mjs")
          .then(({ createDescent }) =>
            createDescent({
              canvas,
              region: INTRO_REGION,
              onLoad: (ratio) => {
                // 장면을 다 만들 때까지는 100%로 두지 않는다.
                loaded = Math.min(0.99, ratio);
              },
            }),
          )
          .then((made) => {
            if (gone) {
              made.dispose();
              return;
            }
            scene = made;
            loaded = 1;
          })
          // 조각을 못 받았거나 그래픽 장치가 거절하면 그림으로 이어 간다.
          .catch(showStills);
      } else showStills();
    }

    let frame = 0;
    let before = performance.now();
    let shown = 0;
    let openedAt = 0;
    let progress = 0;
    let arrived = false;
    let drawn = 0;
    let judged = false;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const step = Math.min(0.05, (now - before) / 1000);
      before = now;
      if (!openedAt) {
        shown = Math.min(1, loaded, shown + step / COUNT_SECONDS[mode]);
        if (arcRef.current) arcRef.current.style.strokeDashoffset = String(1 - shown);
        if (percentRef.current) percentRef.current.textContent = `${Math.round(shown * 100)}%`;
        const beat = shown < 0.34 ? "3" : shown < 0.67 ? "2" : "1";
        const count = countRef.current;
        if (count && count.dataset.beat !== beat) {
          count.dataset.beat = beat;
          count.textContent = beat === "1" ? "" : beat;
          count.animate(
            [
              { opacity: 0, transform: "scale(1.16)", filter: "blur(6px)" },
              { opacity: 1, transform: "none", filter: "blur(0)" },
            ],
            { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" },
          );
        }
        if (shown < 1) return;
        openedAt = now;
        if (mode === "short") {
          cancelAnimationFrame(frame);
          onShortEnd();
          return;
        }
        setOpen(true);
      }
      const since = (now - openedAt) / 1000 - 0.9;
      const goal = clamp(overlay.scrollTop / (overlay.scrollHeight - overlay.clientHeight));
      progress += (goal - progress) * (1 - Math.exp(-step * 7));
      overlay.style.setProperty(
        "--hero",
        String(smooth(0, 1, since) * (1 - smooth(0, 0.034, progress))),
      );
      overlay.style.setProperty(
        "--sky",
        String(smooth(0.29, 0.34, progress) * (1 - smooth(0.43, 0.5, progress))),
      );
      overlay.style.setProperty("--shop", String(smooth(0.985, 0.998, progress)));
      // 열린 뒤 2초 동안 초당 12장도 못 그리는 기기면 3D를 거두고 그림으로 바꾼다.
      drawn += 1;
      if (scene && !judged && now - openedAt > 2000) {
        judged = true;
        if (drawn < 24 && !document.hidden) {
          scene.dispose();
          scene = undefined;
          setStills(true);
        }
      }
      if (scene) scene.draw(progress, since, now / 1000);
      else {
        for (const [index, picture] of overlay.querySelectorAll("img").entries()) {
          const at = STILLS[index]?.at ?? 1;
          const last = STILLS[index - 1]?.at ?? -1;
          // 앞 그림 위에 다음 그림이 겹쳐 나타난다.
          picture.style.opacity = String(index ? smooth((at + last) / 2, at, progress) : 1);
          picture.style.transform = `scale(${1 + Math.max(0, progress - Math.max(0, last)) * 0.25})`;
        }
      }
      if (progress > 0.997 && !arrived) {
        arrived = true;
        onArrive();
      }
    };
    frame = requestAnimationFrame(tick);

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      listeners.abort();
      scene?.dispose();
      // 스토어로 들어간 뒤 뒤로 가면 메인이 바로 보이게 한다(화면이 바뀌기 전에 적으면 메인이 잠깐 드러난다).
      if (arrived) html.setAttribute("data-intro", "done");
      html.style.overflow = "";
      document.querySelector("[data-home-page]")?.removeAttribute("inert");
    };
  }, []);

  if (!active) return null;

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      className={`${styles.overlay} ${open ? styles.open : styles.loading}`}
      data-intro-overlay=""
      data-lenis-prevent=""
      role="dialog"
      aria-modal="true"
      aria-label={text.label}
    >
      <div className={styles.stage}>
        <div aria-hidden="true">
          <canvas ref={canvasRef} className={styles.canvas} />
        </div>
        {stills &&
          STILLS.map(({ src }) => (
            // biome-ignore lint/performance/noImgElement: 이 앱은 그림 최적화를 끄고, 굴린 만큼 투명도를 직접 바꾼다.
            <img key={src} src={src} alt="" className={styles.still} />
          ))}
        <div className={`${styles.caption} ${styles.hero}`}>
          <p className={styles.line}>{text.line}</p>
          <span className={styles.hint}>{text.hint}</span>
        </div>
        <div className={`${styles.caption} ${styles.sky}`}>
          <h2 className={styles.place}>{text.place}</h2>
          <p className={styles.route}>{text.route}</p>
        </div>
        <p className={styles.source}>{text.source}</p>
        <div className={styles.pre}>
          <svg className={styles.ring} viewBox="0 0 550 550" aria-hidden="true" focusable="false">
            <circle className={styles.track} cx="275" cy="275" r="273" />
            <circle ref={arcRef} className={styles.arc} cx="275" cy="275" r="273" pathLength="1" />
          </svg>
          <div className={styles.mark}>
            <span ref={countRef} className={styles.count} aria-hidden="true" />
            <h1 className={styles.title}>{text.title}</h1>
          </div>
          <span ref={percentRef} className={styles.percent} aria-hidden="true">
            0%
          </span>
        </div>
        <p className={styles.shop}>{text.enter}</p>
        <button type="button" className={styles.skip} onClick={finish}>
          {text.skip}
        </button>
      </div>
      <div className={styles.road} aria-hidden="true" />
    </div>
  );
}
