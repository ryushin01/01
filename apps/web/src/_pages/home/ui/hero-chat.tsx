"use client";

/**
 * 메인 히어로의 상담 창(장식). 손님과 봇이 대화하는 장면이 저절로 흘러가고, 창을 끌어 옮기거나 크기를 바꿀 수 있다.
 * 실제 상담은 /consult에 있다. 이 창은 보조기기에는 숨긴다.
 */
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "@/shared/lib";
import styles from "./hero-chat.module.css";

// 대화 장면 하나(번역 파일에서 온다): 질문 → 답 → 질문 → 답 + 첨부 파일 카드
export interface ChatScenario {
  user1: string;
  ai1: string;
  user2: string;
  ai2: string;
  artifactName: string;
  artifactDetail: string;
}

// 화면 문구(서버 컴포넌트가 번역해서 넘긴다)
interface Props {
  scenarios: ChatScenario[];
  tab: string;
  hints: string[];
  placeholder: string;
  label: string;
}

// 대화창에 보이는 줄: 손님 말 / 봇의 답(파일 카드가 붙을 수 있다) / "입력 중" 점 셋. role로 갈리는 구별된 유니온이다.
type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "ai"; text: string; file?: { name: string; detail: string } }
  | { id: number; role: "dots" };

// 장면을 순서대로 보여 줄 단계(아직 id가 없는 줄)
type Step = { role: "user"; text: string } | { role: "dots" } | Extract<Message, { role: "ai" }>;

// 단계마다 기다리는 시간(ms). 마지막 값은 한 장면이 끝난 뒤 머무는 시간
// 창 크기의 최소 너비·높이와 최대 한 변(px)
const DELAYS = [800, 1500, 1800, 2500, 1200, 1800, 4000];
const MIN_W = 280;
const MIN_H = 300;
const MAX = 700;

/**
 * 장면 하나를 여섯 단계(질문 · 점 · 답 · 질문 · 점 · 답)로 편다.
 */
function stepsOf(scenario: ChatScenario): Step[] {
  const finalAi: Extract<Message, { role: "ai" }> = { id: 0, role: "ai", text: scenario.ai2 };
  if (scenario.artifactName) {
    finalAi.file = { name: scenario.artifactName, detail: scenario.artifactDetail };
  }
  return [
    { role: "user", text: scenario.user1 },
    { role: "dots" },
    { id: 0, role: "ai", text: scenario.ai1 },
    { role: "user", text: scenario.user2 },
    { role: "dots" },
    finalAi,
  ];
}

/**
 * 글을 단어 두 개씩 이어 붙이며 타자 치듯 보여 준다. instant면 처음부터 전부 보인다.
 */
function Typed({ text, instant, onDone }: { text: string; instant: boolean; onDone?: () => void }) {
  const words = text.split(" ");
  const [count, setCount] = useState(instant ? words.length : 0);
  // 부모가 렌더마다 새 함수를 넘겨도 아래 이펙트가 다시 돌지 않도록 "끝났다" 알림은 Effect Event로 부른다.
  const notifyDone = useEffectEvent(() => onDone?.());
  // count가 바뀔 때마다 다음 두 단어를 30ms 뒤에 예약한다. 다 보였으면 끝났다고 알린다.
  useEffect(() => {
    if (count >= words.length) {
      notifyDone();
      return;
    }
    const timer = setTimeout(() => setCount((n) => Math.min(n + 2, words.length)), 30);
    return () => clearTimeout(timer);
  }, [count, words.length]);
  return <>{words.slice(0, count).join(" ")}</>;
}

/**
 * 봇의 말풍선. 글이 다 나온 뒤에 첨부 파일 카드가 나타난다.
 */
function AiMessage({
  message,
  instant,
}: {
  message: Extract<Message, { role: "ai" }>;
  instant: boolean;
}) {
  const [done, setDone] = useState(instant);
  return (
    <div className={`${styles.msg} ${styles.msgAi}`}>
      <Typed
        text={message.text}
        instant={instant}
        onDone={message.file ? () => setDone(true) : undefined}
      />
      {done && message.file ? (
        <div className={styles.artifactWrap}>
          <div className={styles.artifact}>
            <div className={styles.fileIcon}>
              <span>PDF</span>
            </div>
            <div className={styles.fileInfo}>
              <span className={styles.fileName}>{message.file.name}</span>
              <span className={styles.fileSize}>{message.file.detail}</span>
            </div>
            <svg className={styles.fileDl} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 2v8.5M4.5 7.5 8 11l3.5-3.5M3 13h10" />
            </svg>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * 대화 장면을 단계대로 흘려보낸다. 한 장면이 끝나면 지우고 다음 장면으로 넘어가 끝없이 돈다.
 */
function Conversation({
  scenarios,
  placeholder,
  reduced,
}: {
  scenarios: ChatScenario[];
  placeholder: string;
  reduced: boolean;
}) {
  // shown: 지금 보이는 줄, step: 다음에 보일 단계, index: 몇 번째 장면인지
  const [shown, setShown] = useState<Message[]>([]);
  const [step, setStep] = useState(0);
  const [index, setIndex] = useState(0);
  const nextId = useRef(0);
  const scenario = scenarios[reduced ? 0 : index] ?? scenarios[0];
  // 장면이 바뀔 때만 단계를 다시 만든다(useMemo). 렌더마다 새 배열이면 아래 이펙트가 매번 타이머를 다시 건다.
  const steps = useMemo(() => (scenario ? stepsOf(scenario) : []), [scenario]);

  // step이 바뀔 때마다 다음 단계를 예약한다: 줄 추가 → (다 보였으면) 잠깐 머묾 → 지우고 다음 장면.
  useEffect(() => {
    if (reduced || steps.length === 0) return;
    if (step > steps.length) {
      const timer = setTimeout(() => {
        setShown([]);
        setStep(0);
        setIndex((n) => (n + 1) % scenarios.length);
      }, 800);
      return () => clearTimeout(timer);
    }
    if (step === steps.length) {
      const timer = setTimeout(() => setStep((n) => n + 1), DELAYS[6]);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => {
      const current = steps[step];
      if (!current) return;
      nextId.current += 1;
      const id = nextId.current;
      setShown((list) =>
        current.role === "dots"
          ? [...list, { id, role: "dots" }]
          : [...list.filter((item) => item.role !== "dots"), { ...current, id }],
      );
      setStep((n) => n + 1);
    }, DELAYS[step] ?? 1500);
    return () => clearTimeout(timer);
  }, [step, steps, reduced, scenarios.length]);

  // 동작 줄이기: 흘려보내지 않고 첫 장면을 완성된 상태로만 보여 준다.
  const list: Message[] = reduced
    ? steps.flatMap((item, id): Message[] => (item.role === "dots" ? [] : [{ ...item, id }]))
    : shown;

  return (
    <div className={styles.face}>
      <div className={styles.faceBody}>
        <div
          className={`${styles.msgs} ${!reduced && step > steps.length ? styles.msgsFading : ""}`}
        >
          {list.map((item) => {
            if (item.role === "dots") {
              return (
                <div key={item.id} className={`${styles.msg} ${styles.msgDots}`}>
                  <span className={styles.dot} />
                  <span className={styles.dot} />
                  <span className={styles.dot} />
                </div>
              );
            }
            if (item.role === "ai") {
              return <AiMessage key={item.id} message={item} instant={reduced} />;
            }
            return (
              <div key={item.id} className={`${styles.msg} ${styles.msgUser}`}>
                {item.text}
              </div>
            );
          })}
        </div>
        <div className={styles.inputWrap}>
          <span className={styles.inputPlus}>+</span>
          <span className={styles.inputText}>{placeholder}</span>
          <div className={styles.inputTools}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <circle cx="7" cy="7" r="4.5" />
              <line x1="10.2" y1="10.2" x2="14" y2="14" />
            </svg>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M13.5 7.5l-5.8 5.8a3.2 3.2 0 0 1-4.5-4.5L9 3a2 2 0 0 1 2.8 2.8L6 11.5a.8.8 0 0 1-1.1-1.1L10.5 5" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 머리줄의 도움말("끌어서 옮기기" / "모서리로 크기 바꾸기")을 3.5초마다 번갈아 보여 준다.
 */
function RotatingHint({ hints }: { hints: string[] }) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (hints.length < 2) return;
    let swap: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      setVisible(false);
      swap = setTimeout(() => {
        setIndex((n) => (n + 1) % hints.length);
        setVisible(true);
      }, 400);
    }, 3500);
    return () => {
      clearInterval(timer);
      clearTimeout(swap);
    };
  }, [hints.length]);
  return (
    <span className={`${styles.hint} ${visible ? "" : styles.hintFading}`}>{hints[index]}</span>
  );
}

// 크기 조절 손잡이의 방향: 네 변과 네 모서리
type Dir = "t" | "r" | "b" | "l" | "tl" | "tr" | "bl" | "br";
const DIRS: readonly string[] = ["t", "r", "b", "l", "tl", "tr", "bl", "br"];
/**
 * 글자가 방향 값인지 확인하는 타입 가드(data-rz 속성에서 읽은 값을 좁힌다)
 */
function isDir(value: string | undefined): value is Dir {
  return value !== undefined && DIRS.includes(value);
}
// 손잡이 여덟 개와 각각의 CSS 클래스
const HANDLES: { dir: Dir; className: string }[] = [
  { dir: "t", className: styles.rzT ?? "" },
  { dir: "r", className: styles.rzR ?? "" },
  { dir: "b", className: styles.rzB ?? "" },
  { dir: "l", className: styles.rzL ?? "" },
  { dir: "tl", className: styles.rzTl ?? "" },
  { dir: "tr", className: styles.rzTr ?? "" },
  { dir: "bl", className: styles.rzBl ?? "" },
  { dir: "br", className: styles.rzBr ?? "" },
];

// 값을 min~max 사이로 가둔다.
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/**
 * 창을 끌어 옮기고 모서리로 크기를 바꾸게 한다. ref 콜백으로 쓰며(`<div ref={makeMovable}>`),
 * 돌려준 함수는 창이 화면에서 떼어질 때 React가 불러 리스너를 정리한다(React 19의 ref 정리 함수).
 * 위치·크기는 화면을 다시 그릴 필요가 없는 값이라 state나 useRef 대신 이 함수 안의 변수로 둔다.
 * 이동 범위는 히어로 격자(좌우 2.5rem, 위 6rem, 아래 3rem 안쪽)로 묶는다.
 */
function makeMovable(element: HTMLDivElement): () => void {
  /** 처음 자리에서 옮겨진 거리(px) */
  const offset = { x: 0, y: 0 };
  /** 창 크기. 처음 누를 때 잰다 */
  let size: { w: number; h: number } | null = null;
  /** 크기를 한 번이라도 바꿨는지(바꾸기 전에는 CSS가 정한 크기를 그대로 둔다) */
  let resized = false;
  /** 끌기: 누른 지점에서 창 위치를 뺀 값 */
  let drag: { sx: number; sy: number } | null = null;
  /** 크기 조절: 누른 지점, 그때의 크기(ow·oh)와 위치(ox·oy), 잡은 방향 */
  let resize: {
    sx: number;
    sy: number;
    ow: number;
    oh: number;
    ox: number;
    oy: number;
    dir: Dir;
  } | null = null;

  const apply = () => {
    element.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
    if (resized && size) {
      element.style.width = `${size.w}px`;
      element.style.height = `${size.h}px`;
    }
  };

  // 포인터 시작은 창 하나에 위임한다(머리줄이면 끌기, 손잡이면 크기 조절).
  const onDown = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (!size) {
      const rect = element.getBoundingClientRect();
      size = { w: rect.width, h: rect.height };
    }
    const handle = target.closest("[data-rz]");
    if (handle instanceof HTMLElement && isDir(handle.dataset.rz)) {
      event.stopPropagation();
      resized = true;
      resize = {
        sx: event.clientX,
        sy: event.clientY,
        ow: size.w,
        oh: size.h,
        ox: offset.x,
        oy: offset.y,
        dir: handle.dataset.rz,
      };
      return;
    }
    if (target.closest("[data-chrome]")) {
      drag = { sx: event.clientX - offset.x, sy: event.clientY - offset.y };
    }
  };

  const onMove = (event: PointerEvent) => {
    const grid = element.closest("[data-hero-grid]");
    if (!grid || !size || (!drag && !resize)) return;
    const bounds = grid.getBoundingClientRect();
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const rect = element.getBoundingClientRect();
    const baseLeft = rect.left - offset.x;
    const baseTop = rect.top - offset.y;
    const leftLimit = bounds.left + 2.5 * rem;
    const rightLimit = bounds.right - 2.5 * rem;
    const topLimit = bounds.top + 6 * rem;
    const bottomLimit = bounds.bottom - 3 * rem;
    if (drag) {
      offset.x = clamp(
        event.clientX - drag.sx,
        leftLimit - baseLeft,
        rightLimit - baseLeft - size.w,
      );
      offset.y = clamp(event.clientY - drag.sy, topLimit - baseTop, bottomLimit - baseTop - size.h);
    }
    if (resize) {
      const dx = event.clientX - resize.sx;
      const dy = event.clientY - resize.sy;
      const { dir, ow, oh, ox, oy } = resize;
      if (dir.includes("r")) {
        size.w = clamp(ow + dx, MIN_W, Math.min(MAX, rightLimit - (baseLeft + offset.x)));
      }
      if (dir.includes("l")) {
        const next = clamp(ow - dx, MIN_W, Math.min(MAX, baseLeft + ox + ow - leftLimit));
        offset.x = ox + (ow - next);
        size.w = next;
      }
      if (dir.includes("b")) {
        size.h = clamp(oh + dy, MIN_H, Math.min(MAX, bottomLimit - (baseTop + offset.y)));
      }
      if (dir.includes("t")) {
        const next = clamp(oh - dy, MIN_H, Math.min(MAX, baseTop + oy + oh - topLimit));
        offset.y = oy + (oh - next);
        size.h = next;
      }
    }
    apply();
  };

  const onUp = () => {
    drag = null;
    resize = null;
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  element.addEventListener("pointerdown", onDown, { signal });
  document.addEventListener("pointermove", onMove, { signal });
  document.addEventListener("pointerup", onUp, { signal });
  document.addEventListener("pointercancel", onUp, { signal });
  return () => listeners.abort();
}

/**
 * 히어로 왼쪽 아래의 상담 창. 끌기·크기 조절은 ref 콜백(makeMovable)이, 대화는 Conversation이 맡는다.
 */
export function HeroChat({ scenarios, tab, hints, placeholder }: Props) {
  const reduced = useReducedMotion();

  return (
    // aria-hidden: 장식이라 스크린 리더가 건너뛴다. data-hero="chat": 메인 연출이 등장 애니메이션을 붙일 표시
    <div className={styles.chat} aria-hidden="true" role="presentation" data-hero="chat">
      <div ref={makeMovable} className={styles.inner}>
        {/* 창의 머리줄(신호등 단추 셋, 탭 이름, 도움말). data-chrome이 "여기를 잡으면 끌기"라는 표시다. */}
        <div className={styles.chrome} data-chrome="">
          <div className={styles.traffic}>
            <span className={`${styles.tl} ${styles.tlClose}`} />
            <span className={`${styles.tl} ${styles.tlMin}`} />
            <span className={`${styles.tl} ${styles.tlMax}`} />
          </div>
          <span className={styles.tab}>{tab}</span>
          <RotatingHint hints={hints} />
        </div>
        <div className={styles.body}>
          <Conversation scenarios={scenarios} placeholder={placeholder} reduced={reduced} />
        </div>
        {/* 크기 조절 손잡이 여덟 개(변 넷 + 모서리 넷) */}
        {HANDLES.map(({ dir, className }) => (
          <div key={dir} className={`${styles.rz} ${className}`} data-rz={dir} />
        ))}
      </div>
    </div>
  );
}
