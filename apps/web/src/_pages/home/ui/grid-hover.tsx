"use client";

import styles from "./home.module.css";

const BLOCK = 16;
const RADIUS = 70;
const CLUSTER = 14;
const LIFETIME = 800;

interface Cell {
  element: HTMLDivElement;
  x: number;
  y: number;
  gridX: number;
  gridY: number;
  endsAt: number;
}

/**
 * 조각 판을 채우고 마우스를 따라 켜는 일. `<div ref={mountGrid}>`처럼 ref 자리에 넘기면 React가 요소를 붙일 때
 * 부르고, 여기서 돌려준 함수를 요소를 뗄 때 불러 준다(React 19의 ref 정리 함수).
 * 요소가 있는 동안만 필요한 일이라 useRef + useEffect 대신 이 방식이 더 짧고, 컴포넌트 밖 함수라 다시 만들어지지 않는다.
 */
function mountGrid(overlay: HTMLDivElement): (() => void) | undefined {
  const host = overlay.parentElement;
  if (!host) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const cols = Math.ceil(host.offsetWidth / BLOCK);
  const rows = Math.ceil(host.offsetHeight / BLOCK);
  const cells: Cell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const element = document.createElement("div");
      element.className = styles.gridHoverBlock ?? "";
      element.style.width = `${BLOCK}px`;
      element.style.height = `${BLOCK}px`;
      element.style.left = `${col * BLOCK}px`;
      element.style.top = `${row * BLOCK}px`;
      overlay.appendChild(element);
      cells.push({
        element,
        x: col * BLOCK + BLOCK / 2,
        y: row * BLOCK + BLOCK / 2,
        gridX: col,
        gridY: row,
        endsAt: 0,
      });
    }
  }
  const active = styles.gridHoverBlockActive ?? "";
  /** 지금 켜져 있는 조각(꺼질 시각이 지났는지 프레임마다 이 묶음만 본다) */
  const lit = new Set<Cell>();
  const light = (cell: Cell, endsAt: number) => {
    cell.element.classList.add(active);
    cell.endsAt = endsAt;
    lit.add(cell);
  };
  /** 칸 좌표로 조각 찾기(조각은 행 → 열 순서로 만들었으므로 위치를 바로 계산할 수 있다) */
  const cellAt = (gridX: number, gridY: number): Cell | undefined =>
    gridX < 0 || gridX >= cols || gridY < 0 || gridY >= rows
      ? undefined
      : cells[gridY * cols + gridX];

  const onMove = (event: MouseEvent) => {
    const rect = host.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    // 마우스가 놓인 칸이 곧 가장 가까운 조각이다(예전에는 조각 수천 개의 거리를 전부 쟀다).
    const nearest = cellAt(Math.floor(px / BLOCK), Math.floor(py / BLOCK));
    if (!nearest || Math.hypot(px - nearest.x, py - nearest.y) > RADIUS) return;
    const now = Date.now();
    light(nearest, now + LIFETIME);
    const steps = Math.floor(Math.random() * CLUSTER) + 1;
    let current = nearest;
    const used = new Set([nearest]);
    for (let step = 0; step < steps; step++) {
      // 둘레 여덟 칸 가운데 아직 쓰지 않은 칸
      const around: Cell[] = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cell = cellAt(current.gridX + dx, current.gridY + dy);
          if (cell && !used.has(cell)) around.push(cell);
        }
      }
      const next = around[Math.floor(Math.random() * around.length)];
      if (!next) break;
      light(next, now + LIFETIME + 10 * step);
      used.add(next);
      current = next;
    }
  };

  let frame = requestAnimationFrame(function tick() {
    const now = Date.now();
    for (const cell of lit) {
      if (now > cell.endsAt) {
        cell.element.classList.remove(active);
        lit.delete(cell);
      }
    }
    frame = requestAnimationFrame(tick);
  });
  host.addEventListener("mousemove", onMove);
  return () => {
    host.removeEventListener("mousemove", onMove);
    cancelAnimationFrame(frame);
    overlay.replaceChildren();
  };
}

/** 히어로 위에서 마우스를 움직이면 16px 조각이 이어 붙으며 잠깐 켜진다. */
export function GridHover() {
  return <div ref={mountGrid} className={styles.gridHover} aria-hidden="true" />;
}
