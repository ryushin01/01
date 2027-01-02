"use client";

/**
 * 반원 다이얼: 좌우로 끌면 원판이 돌아 값이 바뀐다. 스토어 사진 벽의 다이얼을 목록(가격대)과 상세(돌려 보기)에서도 쓴다.
 * 키보드는 두 가지다. 눈금이 링크면(목록) Tab과 Enter로, 아니면 안의 슬라이더에 초점을 두고 화살표로 바꾼다.
 */
import { type CSSProperties, type PointerEvent, type ReactNode, useRef, useState } from "react";
import styles from "./dial.module.css";

interface Mark {
  at: number;
  content: ReactNode;
}

interface Props {
  // 지금 값(몇 번째 칸). 끝없이 도는 다이얼에서는 음수나 한 바퀴를 넘은 수도 온다.
  value: number;
  // 한 칸을 도는 각(도)
  gap: number;
  // 칸 수. loop면 마지막 다음이 처음이다.
  steps: number;
  loop?: boolean;
  // 끄는 동안에도 값을 알릴지, 놓은 뒤에만 알릴지
  live?: boolean;
  onTurn: (value: number) => void;
  // 손을 대거나 초점이 왔을 때(그림을 미리 받는 데 쓴다)
  onReady?: () => void;
  marks: Mark[];
  // 가운데에 크게 적을 값과 그 아래 설명
  title: string;
  note: string;
  // 눈금이 링크가 아닐 때의 슬라이더 이름
  label?: string;
  // 사진 위에 얹는지
  plain?: boolean;
}

// 한 칸을 나누는 잔눈금 수
const FINE = 5;

export function Dial({
  value,
  gap,
  steps,
  loop = false,
  live = false,
  onTurn,
  onReady,
  marks,
  title,
  note,
  label,
  plain = false,
}: Props) {
  // 끄는 동안의 자리. 놓으면 가까운 칸으로 간다.
  const [held, setHeld] = useState<number | null>(null);
  const grabRef = useRef<{ x: number; from: number; radius: number; moved: boolean } | null>(null);
  const limit = (next: number) => (loop ? next : Math.min(steps - 1, Math.max(0, next)));

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    onReady?.();
    const radius = Number.parseFloat(
      getComputedStyle(event.currentTarget).getPropertyValue("--radius"),
    );
    grabRef.current = { x: event.clientX, from: value, radius, moved: false };
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const grab = grabRef.current;
    if (!grab) return;
    const dx = event.clientX - grab.x;
    if (!grab.moved) {
      // 조금 움직인 것은 눈금을 누른 것이다.
      if (Math.abs(dx) < 5) return;
      grab.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    // 잡은 눈금이 손가락을 따라오는 각
    const degrees = (dx / grab.radius) * (180 / Math.PI);
    const next = limit(grab.from - degrees / gap);
    setHeld(next);
    if (live && Math.round(next) !== value) onTurn(Math.round(next));
  };
  const up = () => {
    const grab = grabRef.current;
    grabRef.current = null;
    if (held !== null && grab?.moved && Math.round(held) !== value) onTurn(Math.round(held));
    setHeld(null);
  };

  const ticks = loop ? steps * FINE : (steps - 1) * FINE + 1;
  const turned = held ?? value;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 끌기는 덤이고, 같은 일을 안의 링크나 슬라이더로 한다.
    <div
      className={styles.dial}
      data-held={held === null ? undefined : ""}
      data-plain={plain ? "" : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerEnter={onReady}
      // 끌고 나서 손을 뗀 자리가 링크 위여도 눌린 것으로 치지 않는다.
      onClickCapture={(event) => {
        if (held === null) return;
        event.preventDefault();
        event.stopPropagation();
      }}
      onDragStart={(event) => event.preventDefault()}
    >
      <div className={styles.disc}>
        <div className={styles.wheel} style={{ rotate: `${-turned * gap}deg` }}>
          {Array.from({ length: ticks }, (_, index) => (
            <i
              // biome-ignore lint/suspicious/noArrayIndexKey: 눈금은 차례가 곧 자리라 바뀌지 않는다.
              key={index}
              className={styles.tick}
              data-major={index % FINE === 0 ? "" : undefined}
              style={{ "--at": `${(index / FINE) * gap}deg` } as CSSProperties}
            />
          ))}
          {marks.map(({ at, content }) => (
            <div
              key={at}
              className={styles.mark}
              style={{ "--at": `${at * gap}deg` } as CSSProperties}
            >
              {content}
            </div>
          ))}
        </div>
      </div>
      <i className={styles.needle} />
      <div className={styles.center} aria-hidden="true">
        <strong>{title}</strong>
        <span>{note}</span>
      </div>
      {label ? (
        <input
          type="range"
          className={styles.input}
          aria-label={label}
          aria-valuetext={title}
          min={0}
          max={steps - 1}
          value={((value % steps) + steps) % steps}
          onFocus={onReady}
          onChange={(event) => onTurn(limit(Number(event.currentTarget.value)))}
          onKeyDown={(event) => {
            const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
            if (!step) return;
            // 끝에서 멈추지 않고 이어 돈다.
            event.preventDefault();
            onTurn(limit(value + step));
          }}
        />
      ) : null}
    </div>
  );
}
