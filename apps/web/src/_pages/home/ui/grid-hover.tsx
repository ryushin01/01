"use client";

import { useEffect, useRef } from "react";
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

/** 히어로 위에서 마우스를 움직이면 16px 조각이 이어 붙으며 잠깐 켜진다. */
export function GridHover() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overlay = ref.current;
    const host = overlay?.parentElement;
    if (!overlay || !host) return;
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

    const onMove = (event: MouseEvent) => {
      const rect = host.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      let nearest: Cell | null = null;
      let best = Number.POSITIVE_INFINITY;
      for (const cell of cells) {
        const distance = Math.hypot(px - cell.x, py - cell.y);
        if (distance < best) {
          best = distance;
          nearest = cell;
        }
      }
      if (!nearest || best > RADIUS) return;
      const now = Date.now();
      nearest.element.classList.add(active);
      nearest.endsAt = now + LIFETIME;
      const steps = Math.floor(Math.random() * CLUSTER) + 1;
      let current = nearest;
      const used = [nearest];
      for (let step = 0; step < steps; step++) {
        const around = cells.filter(
          (cell) =>
            !used.includes(cell) &&
            Math.abs(cell.gridX - current.gridX) <= 1 &&
            Math.abs(cell.gridY - current.gridY) <= 1,
        );
        const next = around[Math.floor(Math.random() * around.length)];
        if (!next) break;
        next.element.classList.add(active);
        next.endsAt = now + LIFETIME + 10 * step;
        used.push(next);
        current = next;
      }
    };

    let frame = requestAnimationFrame(function tick() {
      const now = Date.now();
      for (const cell of cells) {
        if (cell.endsAt > 0 && now > cell.endsAt) {
          cell.element.classList.remove(active);
          cell.endsAt = 0;
        }
      }
      frame = requestAnimationFrame(tick);
    });
    host.addEventListener("mousemove", onMove);
    return () => {
      host.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(frame);
      while (overlay.firstChild) overlay.removeChild(overlay.firstChild);
    };
  }, []);

  return <div ref={ref} className={styles.gridHover} aria-hidden="true" />;
}
