"use client";

/**
 * 이벤트의 불꽃 무대. 한 점의 불씨가 터지며 시작하고, 아래로 굴리면 종이가 타들어 가며 다음 장면(카테고리 할인)이 드러난다.
 * 화면에 붙은 무대 하나 위에서 장면 여덟이 갈아든다. 그리기는 lib/fire, 장면의 차례와 색은 model/scenes가 맡는다.
 * 움직임 줄이기에서는 불꽃과 불티를 멈추고 장면만 바뀐다. 아래의 할인 목록(event-page)으로도 같은 곳에 갈 수 있다.
 */
import NextLink from "next/link";
import { type CSSProperties, useEffect, useRef } from "react";
import type { Category } from "@/entities/product";
import { hasFastGraphics } from "@/shared/lib";
import { createFire, paletteOf } from "../lib/fire";
import { PALETTES, SCENE_LENGTH, SCENES, sceneAt, smooth, wordsAt } from "../model/scenes";
import styles from "./fire-stage.module.css";

interface Deal {
  category: Category;
  name: string;
  lines: string[];
  title: string;
  count: string;
}

interface Props {
  title: string;
  lead: string;
  arcTop: string;
  arcBottom: string;
  hint: string;
  storyEyebrow: string;
  story: string[];
  deals: Deal[];
  go: string;
  nav: string;
  sceneNames: string[];
}

const colors = SCENES.map((scene) => paletteOf(PALETTES[scene]));
const colorOf = (index: number) =>
  colors[Math.min(colors.length - 1, index)] ?? new Float32Array(12);

/** 한 줄씩 왼쪽부터 또렷해지는 글 */
function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((line, index) => (
    <span
      key={line}
      className={styles.line}
      style={
        {
          "--from": index / (lines.length + 1.5),
          "--span": 2.5 / (lines.length + 1.5),
        } as CSSProperties
      }
    >
      {line}
    </span>
  ));
}

export function FireStage(text: Props) {
  const roadRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const road = roadRef.current;
    const canvas = canvasRef.current;
    if (!road || !canvas) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 그래픽 장치가 없으면 첫 불꽃을 그리는 동안 글이 몇 초씩 늦어지므로, 글을 기다림 없이 보인다.
    const waits = !calm && hasFastGraphics();
    const fire = createFire(canvas);
    road.dataset.live = fire ? "fire" : "plain";
    const scenes = [...road.querySelectorAll<HTMLElement>("[data-scene]")];
    const dots = [...road.querySelectorAll<HTMLElement>("[data-dot]")];
    let frame = 0;
    let begun = 0;
    let position = -1;
    let lastBurst = 0;
    let shown = -1;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const box = road.getBoundingClientRect();
      // 무대가 화면 밖이면 그리지 않는다.
      if (box.bottom < 0 || document.hidden) return;
      begun ||= now;
      const time = now / 1000;
      const since = waits ? (now - begun) / 1000 : 9;
      const unit = window.innerHeight * SCENE_LENGTH;
      const goal = Math.max(0, -box.top / unit);
      position = position < 0 || calm ? goal : position + (goal - position) * 0.14;
      const { index, burn } = sceneAt(position);

      for (const [at, scene] of scenes.entries()) {
        const { enter, leave } = wordsAt(at, position);
        const seen = position > at - 0.02 && leave < 1 && (at === index || at === index + 1);
        // 안 보이는 장면의 링크는 눌리지도, Tab으로 잡히지도 않는다.
        scene.style.visibility = seen ? "visible" : "hidden";
        if (!seen) continue;
        scene.style.setProperty("--enter", String(at === 0 ? smooth(1.9, 3.6, since) : enter));
        scene.style.setProperty("--leave", String(leave));
        // 상품은 멀리서 다가와 옆으로 지나간다.
        scene.style.setProperty("--near", String(Math.min(1, Math.max(0, position - at))));
      }
      if (index !== shown) {
        shown = index;
        for (const [at, dot] of dots.entries()) {
          if (at === index) dot.setAttribute("aria-current", "step");
          else dot.removeAttribute("aria-current");
        }
      }
      if (!fire) return;
      if (!calm && !lastBurst) {
        // 첫 불꽃: 가운데의 불씨가 터진다.
        fire.burst(0, 0.04, time + 1.15, 1.25);
        lastBurst = time + 2;
      }
      // 그 뒤로는 하늘에서 천천히 터진다. 눈부시지 않게 2초에 한 번보다 잦지 않다.
      if (!calm && burn === 0 && time - lastBurst > (index === 0 ? 2.6 : 5)) {
        lastBurst = time;
        const side = Math.random() < 0.5 ? -1 : 1;
        const wide = window.innerWidth / window.innerHeight;
        const power = index === 0 ? 0.55 + Math.random() * 0.25 : 0.42;
        const x = side * wide * (0.5 + Math.random() * 0.35);
        // 글이 있는 장면에서는 글보다 위에서 터진다.
        const y = index === 0 ? 0.2 + Math.random() * 0.5 : 0.55 + Math.random() * 0.2;
        fire.burst(x, y, time, power);
      }
      fire.draw(calm ? 40 : time % 10000, {
        from: colorOf(index),
        to: colorOf(index + 1),
        seeds: [index + 1, index + 2],
        burn,
        reveal: index === 0 ? smooth(1.15, 3.1, since) : 1,
        mark: index === 0 ? smooth(1.5, 2.6, since) * (1 - smooth(0.34, 0.6, position)) : 0,
        fill: smooth(2, 4.6, since),
        amount: calm ? 0 : Math.min(1, smooth(1.3, 2.4, since) * (0.45 + burn * 0.55)),
        drift: position * 0.5,
      });
      road.style.setProperty("--seed", String(calm ? 0 : 1 - smooth(1.05, 1.2, since)));
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      fire?.dispose();
    };
  }, []);

  const jump = (at: number) => {
    const road = roadRef.current;
    if (!road) return;
    const top = road.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (at + (at ? 0.38 : 0)) * window.innerHeight * SCENE_LENGTH });
  };

  return (
    <div
      ref={roadRef}
      className={styles.road}
      style={{ height: `${((SCENES.length - 0.3) * SCENE_LENGTH + 1) * 100}vh` }}
    >
      <div className={styles.stage}>
        <div aria-hidden="true">
          <canvas ref={canvasRef} className={styles.canvas} />
          <span className={styles.seed} />
        </div>
        <section className={`${styles.scene} ${styles.spark}`} data-scene="">
          <svg className={styles.arcs} viewBox="0 0 1000 620" aria-hidden="true" focusable="false">
            <path id="arc-top" d="M 90 190 Q 500 60 910 190" fill="none" />
            <path id="arc-bottom" d="M 90 500 Q 500 640 910 500" fill="none" />
            <text>
              <textPath href="#arc-top" startOffset="50%">
                {text.arcTop}
              </textPath>
            </text>
            <text>
              <textPath href="#arc-bottom" startOffset="50%">
                {text.arcBottom}
              </textPath>
            </text>
          </svg>
          <div className={styles.opening}>
            <h1>{text.title}</h1>
            <p>{text.lead}</p>
            <span>{text.hint}</span>
          </div>
        </section>
        <section className={styles.scene} data-scene="">
          <p className={styles.eyebrow}>{text.storyEyebrow}</p>
          <p className={styles.story}>
            <Lines lines={text.story} />
          </p>
        </section>
        {text.deals.map((deal) => (
          <section key={deal.category} className={`${styles.scene} ${styles.deal}`} data-scene="">
            {/* biome-ignore lint/performance/noImgElement: 이 앱은 그림 최적화를 쓰지 않는다. */}
            <img src={`/event/${deal.category}.webp`} alt="" className={styles.figure} />
            <div className={styles.words}>
              <p className={styles.kind}>
                <Lines lines={[deal.name]} />
              </p>
              <h2 className={styles.offer}>
                <Lines lines={deal.lines} />
              </h2>
              <p className={styles.count}>
                <Lines lines={[deal.count]} />
              </p>
              <NextLink
                className={styles.go}
                href={`/event/${deal.category}`}
                aria-label={deal.title}
              >
                {text.go}
              </NextLink>
            </div>
          </section>
        ))}
        <nav className={styles.dots} aria-label={text.nav}>
          {text.sceneNames.map((name, at) => (
            <button
              key={name}
              type="button"
              data-dot=""
              aria-label={name}
              onClick={() => jump(at)}
            />
          ))}
        </nav>
      </div>
    </div>
  );
}
