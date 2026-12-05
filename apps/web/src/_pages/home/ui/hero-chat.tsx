"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./hero-chat.module.css";

export interface ChatScenario {
  user1: string;
  ai1: string;
  user2: string;
  ai2: string;
  artifactName: string;
  artifactDetail: string;
}

interface Props {
  scenarios: ChatScenario[];
  tab: string;
  hints: string[];
  placeholder: string;
  label: string;
}

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "ai"; text: string; file?: { name: string; detail: string } }
  | { id: number; role: "dots" };

type Step = { role: "user"; text: string } | { role: "dots" } | Extract<Message, { role: "ai" }>;

const DELAYS = [800, 1500, 1800, 2500, 1200, 1800, 4000];
const MIN_W = 280;
const MIN_H = 300;
const MAX = 700;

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

/** 단어를 두 개씩 이어 붙여 타자 치듯 보여 준다. */
function Typed({ text, instant, onDone }: { text: string; instant: boolean; onDone?: () => void }) {
  const words = text.split(" ");
  const [count, setCount] = useState(instant ? words.length : 0);
  useEffect(() => {
    if (count >= words.length) {
      onDone?.();
      return;
    }
    const timer = setTimeout(() => setCount((n) => Math.min(n + 2, words.length)), 30);
    return () => clearTimeout(timer);
  }, [count, words.length, onDone]);
  return <>{words.slice(0, count).join(" ")}</>;
}

function AiMessage({
  message,
  instant,
}: {
  message: Extract<Message, { role: "ai" }>;
  instant: boolean;
}) {
  const [done, setDone] = useState(instant);
  const onDone = useCallback(() => setDone(true), []);
  return (
    <div className={`${styles.msg} ${styles.msgAi}`}>
      <Typed text={message.text} instant={instant} onDone={message.file ? onDone : undefined} />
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

function Conversation({
  scenarios,
  placeholder,
  reduced,
}: {
  scenarios: ChatScenario[];
  placeholder: string;
  reduced: boolean;
}) {
  const [shown, setShown] = useState<Message[]>([]);
  const [step, setStep] = useState(0);
  const [index, setIndex] = useState(0);
  const nextId = useRef(0);
  const scenario = scenarios[reduced ? 0 : index] ?? scenarios[0];
  const steps = scenario ? stepsOf(scenario) : [];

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

  // 동작 줄이기: 한 장면을 완성된 상태로만 보여 준다.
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

type Dir = "t" | "r" | "b" | "l" | "tl" | "tr" | "bl" | "br";
interface ResizeState {
  active: boolean;
  sx: number;
  sy: number;
  ow: number;
  oh: number;
  ox: number;
  oy: number;
  dir: Dir;
}
const DIRS: readonly string[] = ["t", "r", "b", "l", "tl", "tr", "bl", "br"];
function isDir(value: string | undefined): value is Dir {
  return value !== undefined && DIRS.includes(value);
}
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

/**
 * 히어로 왼쪽 아래의 상담 창. 끌어서 옮기고 모서리로 크기를 바꿀 수 있다(장식이라 보조기기에는 숨긴다).
 * 이동 범위는 히어로 격자(좌우 2.5rem, 위 6rem, 아래 3rem 안쪽)로 묶는다.
 */
export function HeroChat({ scenarios, tab, hints, placeholder }: Props) {
  const innerRef = useRef<HTMLDivElement>(null);
  const offset = useRef({ x: 0, y: 0 });
  const size = useRef<{ w: number; h: number } | null>(null);
  const resized = useRef(false);
  const drag = useRef({ active: false, sx: 0, sy: 0 });
  const resize = useRef<ResizeState>({
    active: false,
    sx: 0,
    sy: 0,
    ow: 0,
    oh: 0,
    ox: 0,
    oy: 0,
    dir: "t",
  });
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const measure = useCallback(() => {
    const element = innerRef.current;
    if (!size.current && element) {
      const rect = element.getBoundingClientRect();
      size.current = { w: rect.width, h: rect.height };
    }
  }, []);

  const apply = useCallback(() => {
    const element = innerRef.current;
    if (!element) return;
    element.style.transform = `translate(${offset.current.x}px, ${offset.current.y}px)`;
    if (resized.current && size.current) {
      element.style.width = `${size.current.w}px`;
      element.style.height = `${size.current.h}px`;
    }
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const element = innerRef.current;
      const grid = element?.closest("[data-hero-grid]");
      const dims = size.current;
      if (!element || !grid || !dims) return;
      const bounds = grid.getBoundingClientRect();
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const rect = element.getBoundingClientRect();
      const baseLeft = rect.left - offset.current.x;
      const baseTop = rect.top - offset.current.y;
      if (drag.current.active) {
        const x = event.clientX - drag.current.sx;
        const y = event.clientY - drag.current.sy;
        const minX = bounds.left + 2.5 * rem - baseLeft;
        const maxX = bounds.right - 2.5 * rem - baseLeft - dims.w;
        const minY = bounds.top + 6 * rem - baseTop;
        const maxY = bounds.bottom - 3 * rem - baseTop - dims.h;
        offset.current.x = Math.max(minX, Math.min(maxX, x));
        offset.current.y = Math.max(minY, Math.min(maxY, y));
        apply();
      }
      if (resize.current.active) {
        const dx = event.clientX - resize.current.sx;
        const dy = event.clientY - resize.current.sy;
        const { dir, ow, oh, ox, oy } = resize.current;
        let maxW = MAX;
        let maxH = MAX;
        const rightLimit = bounds.right - 2.5 * rem;
        const leftLimit = bounds.left + 2.5 * rem;
        const topLimit = bounds.top + 6 * rem;
        const bottomLimit = bounds.bottom - 3 * rem;
        if (dir.includes("r")) maxW = Math.min(MAX, rightLimit - (baseLeft + offset.current.x));
        if (dir.includes("l")) maxW = Math.min(MAX, baseLeft + ox + ow - leftLimit);
        if (dir.includes("b")) maxH = Math.min(MAX, bottomLimit - (baseTop + offset.current.y));
        if (dir.includes("t")) maxH = Math.min(MAX, baseTop + oy + oh - topLimit);
        if (dir.includes("r")) dims.w = Math.max(MIN_W, Math.min(maxW, ow + dx));
        if (dir.includes("l")) {
          const next = Math.max(MIN_W, Math.min(maxW, ow - dx));
          offset.current.x = ox + (ow - next);
          dims.w = next;
        }
        if (dir.includes("b")) dims.h = Math.max(MIN_H, Math.min(maxH, oh + dy));
        if (dir.includes("t")) {
          const next = Math.max(MIN_H, Math.min(maxH, oh - dy));
          offset.current.y = oy + (oh - next);
          dims.h = next;
        }
        apply();
      }
    };
    const onUp = () => {
      drag.current.active = false;
      resize.current.active = false;
    };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
    };
  }, [apply]);

  // 포인터 시작은 창 하나에 위임한다(머리줄이면 끌기, 손잡이면 크기 조절).
  useEffect(() => {
    const element = innerRef.current;
    if (!element) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      measure();
      const handle = target.closest("[data-rz]");
      if (handle instanceof HTMLElement && isDir(handle.dataset.rz)) {
        event.stopPropagation();
        const dims = size.current;
        if (!dims) return;
        resized.current = true;
        resize.current = {
          active: true,
          sx: event.clientX,
          sy: event.clientY,
          ow: dims.w,
          oh: dims.h,
          ox: offset.current.x,
          oy: offset.current.y,
          dir: handle.dataset.rz,
        };
        return;
      }
      if (target.closest("[data-chrome]")) {
        drag.current = {
          active: true,
          sx: event.clientX - offset.current.x,
          sy: event.clientY - offset.current.y,
        };
      }
    };
    element.addEventListener("pointerdown", onDown);
    return () => element.removeEventListener("pointerdown", onDown);
  }, [measure]);

  return (
    <div className={styles.chat} aria-hidden="true" role="presentation" data-hero="chat">
      <div ref={innerRef} className={styles.inner}>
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
        {HANDLES.map(({ dir, className }) => (
          <div key={dir} className={`${styles.rz} ${className}`} data-rz={dir} />
        ))}
      </div>
    </div>
  );
}
