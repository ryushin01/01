"use client";

/**
 * 이벤트의 불꽃 무대. 굴리는 만큼 장면 넷이 이어지고, 끝까지 가면 첫 장면으로 돌아온다(docs/EVENT-REFERENCE.md).
 * 시간표는 model/scenes, 배경 그리기는 lib/fire가 맡고, 여기서는 글·상품·카드를 굴린 자리에 맞춘다.
 * 움직임 줄이기나 WebGL이 없는 기기에서는 날아다니는 것을 멈추고, 아래의 할인 목록(event-page)을 함께 보여 준다.
 */
import NextLink from "next/link";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import type { Category } from "@/entities/product";
import { hasFastGraphics } from "@/shared/lib";
import { Logo } from "@/shared/ui";
import { createFire, paletteOf } from "../lib/fire";
import {
  along,
  type Beat,
  BOUQUET,
  beatAt,
  DIVE,
  END,
  HEADS,
  LENGTH,
  linear,
  PASSES,
  PATH,
  SCENES,
  STOPS,
  sceneAt,
  smooth,
  stopAt,
  TEXTS,
  walkerAt,
} from "../model/scenes";
import styles from "./fire-stage.module.css";

interface Deal {
  category: Category;
  name: string;
  offer: string;
  count: string;
  label: string;
}
type TextId = Exclude<keyof typeof TEXTS, "cards">;

interface Props {
  title: string;
  titleLines: string[];
  hint: string;
  words: [string, string];
  menu: { open: string; close: string; home: string };
  heads: string[];
  tails: string[];
  texts: Record<TextId, string[]>;
  deals: Deal[];
  viewDeals: string;
  viewShop: string;
  nav: string;
  sceneNames: string[];
}

const colors = SCENES.map((scene) => paletteOf(scene.paint));
// 혼자 지나가는 상품 넷과, 길 양쪽으로 걸어오는 상품(양쪽에 여섯 가지씩, 두 바퀴)
const SOLO = ["suits", "sunglasses-2", "ties", "suits-2"] as const;
const WALKERS = [
  ["ties-2", "sunglasses", "suits", "rings", "necklaces", "bracelets"],
  ["ties", "rings-2", "suits-2", "sunglasses-2", "bracelets-2", "necklaces-2"],
] as const;
const WALKER_LIST = WALKERS.flatMap((row, side) =>
  [...row, ...row].map((name, order) => ({ name, order, side: side === 0 ? -1 : 1 })),
);

/** 한 줄씩, 왼쪽부터 또렷해지고 왼쪽부터 사라지는 글 */
function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((line, index) => (
    <span
      key={line}
      className={styles.line}
      style={{ "--row": index, "--rows": lines.length } as CSSProperties}
    >
      {line}
    </span>
  ));
}

/** 위아래 두 줄 장식의 끝 고리 */
function Ring({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} viewBox="0 0 13 5" aria-hidden="true" focusable="false">
      <ellipse cx="4.5" cy="2.5" rx="4.2" ry="2.2" />
      <ellipse cx="8.5" cy="2.5" rx="4.2" ry="2.2" />
    </svg>
  );
}

export function FireStage(text: Props) {
  const roadRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const road = roadRef.current;
    const canvas = canvasRef.current;
    if (!road || !canvas) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fast = hasFastGraphics();
    const family = `${getComputedStyle(road).getPropertyValue("--font-cinzel") || "georgia"}, georgia, serif`;
    const fire = createFire(canvas, text.words, family, fast ? 1 : 0.5);
    road.dataset.live = fire && fast && !calm ? "fire" : "plain";
    let gone = false;
    // 마지막으로 그린 자리. 멈춰 있는 화면은 굴렸을 때만 다시 그린다.
    let painted = -1;
    let paintedWidth = 0;
    // 영문 글꼴은 화면에 쓰이지 않아 저절로 받아지지 않는다. 받은 뒤 다시 쓴다.
    void document.fonts
      .load(`600 100px ${family}`, text.words.join(""))
      .then(() => {
        if (gone) return;
        fire?.rewrite();
        painted = -1;
      })
      // 글꼴을 못 받으면 비슷한 명조로 그린 그대로 둔다.
      .catch(() => undefined);

    const pick = (name: string) => [...road.querySelectorAll<HTMLElement>(`[data-${name}]`)];
    const beats = pick("beat").flatMap((element) => {
      const beat = Object.entries(TEXTS).find(([id]) => id === element.dataset.beat)?.[1];
      return beat ? [{ element, beat }] : [];
    });
    const heads = pick("head");
    const dots = pick("dot");
    const solos = pick("solo");
    const walkers = pick("walker");
    const [opening] = pick("opening");
    const [caption] = pick("caption");
    const [bouquet] = pick("bouquet");

    /** 글 묶음 하나를 지금 자리에 맞춘다. 안 보이는 묶음의 링크는 눌리지도, Tab으로 잡히지도 않는다. */
    const show = (element: HTMLElement, beat: Beat, position: number) => {
      const { enter, leave } = beatAt(beat, position);
      const seen = enter > 0 && leave < 1;
      element.style.visibility = seen ? "visible" : "hidden";
      if (!seen) return;
      element.style.setProperty("--enter", String(enter));
      element.style.setProperty("--leave", String(leave));
      if (beat.act) element.style.setProperty("--act", String(linear(beat.act, position)));
    };

    let frame = 0;
    let begun = 0;
    let position = -1;
    let shown = -1;
    let wrapped = false;
    // 그리는 데 걸린 시간을 마흔 장씩 모아 평균이 길면 성기게 바꾼다.
    let last = 0;
    let spent = 0;
    let drawn = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const box = road.getBoundingClientRect();
      // 무대가 화면 밖이면 그리지 않는다.
      if (box.bottom < 0 || document.hidden) return;
      begun ||= now;
      if (fast && last > 0 && now - last < 200) {
        spent += now - last;
        drawn += 1;
        if (drawn === 40) {
          if (spent / drawn > 24) fire?.ease();
          spent = 0;
          drawn = 0;
        }
      }
      last = now;
      const time = (now / 1000) % 10000;
      // 열 때의 연출은 한 번만. 기다릴 까닭이 없는 기기와, 굴려서 돌아온 첫 장면에서는 다 된 모습부터 보인다.
      const since = calm || !fast || wrapped ? 99 : (now - begun) / 1000;
      const high = window.innerHeight;
      const wide = window.innerWidth;
      const goal = Math.max(0, -box.top / high);
      if (!calm && fast && goal >= END - 0.02) {
        // 끝의 그림은 첫 장면과 같다. 눈치채지 못하게 처음으로 옮긴다.
        wrapped = true;
        position = 0;
        window.scrollTo({ top: window.scrollY + box.top, behavior: "instant" });
        return;
      }
      // 크게 건너뛸 때(점을 누르거나 처음 열 때)는 따라가지 않고 바로 옮긴다.
      position =
        position < 0 || calm || !fast || Math.abs(goal - position) > 4
          ? goal
          : position + (goal - position) * 0.12;

      const { from, to, burn } = sceneAt(position);
      const back = position > 34.5;
      for (const { element, beat } of beats) show(element, beat, position);
      for (const [index, element] of heads.entries()) {
        const beat = HEADS[index];
        if (beat) show(element, beat, position);
      }

      // 첫 장면의 글: 처음에는 가운데에서 또렷해졌다가, 아이콘이 나타나면 오른쪽으로 비켜난다.
      const settled = back ? smooth(35.9, 37.2, position) : smooth(6.6, 7.8, since);
      const away = back ? 0 : smooth(0.34, 0.6, position);
      if (opening) {
        const leave = smooth(3.9, 4.6, since);
        const seen = !back && position < 0.3 && leave < 1;
        opening.style.visibility = seen ? "visible" : "hidden";
        opening.style.setProperty("--enter", String(smooth(1.6, 3.2, since)));
        opening.style.setProperty("--leave", String(leave));
      }
      if (caption) {
        caption.style.visibility = settled > 0 && away < 1 ? "visible" : "hidden";
        caption.style.setProperty("--enter", String(settled));
        caption.style.setProperty("--leave", String(away));
      }

      for (const [index, element] of solos.entries()) {
        const pass = PASSES[index];
        const go = pass ? linear(pass.span, position) : 0;
        const seen = pass !== undefined && go > 0 && go < 1;
        element.style.visibility = seen ? "visible" : "hidden";
        if (!seen) continue;
        const near = along(pass.tall, go);
        const x = along(pass.x, go) * wide;
        // 걸음마다 조금씩 오르내린다.
        const y = (along(pass.y, go) + Math.sin(go * 30) * 0.008 * near) * high;
        element.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${near})`;
        element.style.opacity = String(Math.min(1, go * 7, (1 - go) * 6));
        element.style.filter = `blur(${Math.max(0, 1.6 - go * 9)}px)`;
      }

      for (const [index, element] of walkers.entries()) {
        const walker = WALKER_LIST[index];
        const now_ = walker ? walkerAt(walker.order, position) : null;
        element.style.visibility = now_ && walker ? "visible" : "hidden";
        if (!now_ || !walker) continue;
        const { depth, tall, foot, side } = now_;
        // 세로로 긴 화면에서는 옆으로 덜 벌어진다.
        const x = walker.side * side * Math.min(wide, high * 1.75);
        const y =
          (foot - tall / 2 - 0.5 + Math.sin(position * 16 + index * 1.7) * 0.01 * tall) * high;
        element.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${tall})`;
        element.style.opacity = String(Math.min(1, (3.1 - depth) * 2.5, (depth - 0.55) * 6));
        element.style.zIndex = String(100 - Math.round(depth * 30));
      }

      if (bouquet) {
        const born = linear(BOUQUET.in, position);
        const lost = smooth(35.7, 36.7, position);
        bouquet.style.visibility = born > 0 && lost < 1 ? "visible" : "hidden";
        bouquet.style.setProperty("--born", String(born));
        bouquet.style.setProperty("--lost", String(lost));
        const haze = linear(BOUQUET.blur, position) * (1 - linear(BOUQUET.clear, position));
        bouquet.style.setProperty("--haze", String(haze));
      }

      const stop = stopAt(position);
      if (stop !== shown) {
        shown = stop;
        for (const [index, dot] of dots.entries()) {
          if (index === stop) dot.setAttribute("aria-current", "step");
          else dot.removeAttribute("aria-current");
        }
      }

      if (!fire) return;
      const still = calm || !fast;
      if (still && canvas.width === paintedWidth && Math.abs(position - painted) < 0.002) return;
      painted = position;
      paintedWidth = canvas.width;
      const now_ = SCENES[from];
      const next = SCENES[to];
      if (!now_ || !next) return;
      const dive = back ? 0 : linear(DIVE, position);
      // 가운데 불꽃 한 송이: 열 때 한 번, 아이콘의 불꽃이 흩어진 뒤 한 번
      const first = smooth(1.3, 2, since) * (1 - smooth(4.4, 5, since));
      const second = back ? 0 : smooth(0.12, 0.3, position) * (1 - smooth(1.2, 1.5, position));
      const arrive = back ? smooth(35.7, 36.3, position) : smooth(4.3, 5.4, since);
      fire.draw(still ? 40 : time, {
        from: colors[from] ?? new Float32Array(12),
        to: colors[to] ?? new Float32Array(12),
        seeds: [now_.seed, next.seed],
        // 이야기의 물감은 맨 종이로 들어온 뒤에 배어 나온다.
        wash: [
          from === 2 ? now_.wash * smooth(8.5, 9.6, position) : now_.wash,
          to === 2 ? 0 : next.wash,
        ],
        burn,
        open: from === 0 ? smooth(4.1, 6.2, since) : 1,
        mark: from === 0 || back ? arrive * (1 - smooth(0.86, 1, dive)) : 0,
        fill: back ? 1 : linear([4.9, 8.6], since),
        // 굴리면 아이콘 안으로 파고들고, 돌아올 때는 코앞의 흐린 덩어리에서 제자리로 물러난다.
        zoom: back
          ? 1 + 5.5 * (1 - smooth(35.3, 38.4, position)) ** 1.25
          : 1.12 - smooth(4.3, 6.4, since) * 0.12 + 8 * dive + 23 * dive * dive,
        grow: 1 + 8 * dive ** 2.6,
        loose: smooth(0.02, 0.45, dive),
        soft: back ? 0.3 * (1 - smooth(36.1, 37, position)) : 0,
        ink: back ? linear([37.4, 38.7], position) : linear([5.2, 8.2], since),
        onNext: from === 3,
        single: first + second,
        drifting: from === 1 ? 1 - burn : 0,
        path: from === 2 ? linear(PATH, position) : 0,
        splash:
          from === 3
            ? smooth(26, 26.5, position) * (1 - smooth(29.6, 30.6, position)) +
              smooth(35, 35.6, position)
            : 0,
        amount: still
          ? 0
          : from === 1
            ? burn * 0.45
            : from === 0
              ? Math.min(0.4, smooth(4.6, 7, since) * 0.1 + dive * 0.5)
              : from === 3
                ? 0.12
                : 0.45,
        drift: position,
        burst:
          still || back
            ? 0
            : Math.max(0, (position - 0.08) * 1.5) || Math.max(0, since - 4.4) * 0.9,
      });
    };
    frame = requestAnimationFrame(tick);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      fire?.dispose();
    };
  }, [text.words]);

  const jump = (at: number) => {
    const road = roadRef.current;
    if (!road) return;
    const top = road.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (STOPS[at] ?? 0) * window.innerHeight, behavior: "instant" });
  };

  const pill = (
    <button type="button" className={styles.pill} onClick={() => jump(4)}>
      {text.viewDeals}
      <span aria-hidden="true">→</span>
    </button>
  );
  const beat = (id: TextId, action?: ReactNode) => (
    <section className={styles.scene} data-beat={id}>
      <p className={styles.text}>
        <Lines lines={text.texts[id]} />
      </p>
      {action}
    </section>
  );

  return (
    <div
      ref={roadRef}
      className={styles.road}
      data-menu={menu ? "open" : "closed"}
      style={{ height: `${LENGTH * 100}vh` }}
    >
      <div className={styles.stage}>
        <div aria-hidden="true">
          <canvas ref={canvasRef} className={styles.canvas} />
          {SOLO.map((name) => (
            <div key={name} className={styles.solo} data-solo="">
              {/* biome-ignore lint/performance/noImgElement: 이 앱은 그림 최적화를 쓰지 않는다. */}
              <img src={`/event/${name}.webp`} alt="" className={styles.shadow} />
              {/* biome-ignore lint/performance/noImgElement: 위와 같다. */}
              <img src={`/event/${name}.webp`} alt="" />
            </div>
          ))}
          {WALKER_LIST.map(({ name, order, side }) => (
            <div key={`${side}${order}`} className={styles.walker} data-walker="">
              {/* biome-ignore lint/performance/noImgElement: 위와 같다. */}
              <img src={`/event/${name}.webp`} alt="" className={styles.shadow} loading="lazy" />
              {/* biome-ignore lint/performance/noImgElement: 위와 같다. */}
              <img src={`/event/${name}.webp`} alt="" loading="lazy" />
            </div>
          ))}
          <div className={styles.bouquet} data-bouquet="">
            {text.deals.map(({ category }, index) => (
              // biome-ignore lint/performance/noImgElement: 위와 같다.
              <img
                key={category}
                src={`/event/${category}.webp`}
                alt=""
                loading="lazy"
                style={{ "--order": [1, 0, 2, 3, 4, 5][index] } as CSSProperties}
              />
            ))}
          </div>
        </div>

        <p className={`${styles.scene} ${styles.text}`} data-opening="" aria-hidden="true">
          <Lines lines={text.titleLines} />
        </p>
        <div className={styles.caption} data-caption="">
          <h1 aria-label={text.title}>
            <Lines lines={text.titleLines} />
          </h1>
          <svg viewBox="0 0 200 80" aria-hidden="true" focusable="false">
            <path d="M12 24 C 52 19, 118 28, 186 21 C 150 27, 96 25, 64 31" pathLength="1" />
            <path d="M4 73 C 60 67, 130 76, 196 69 C 170 75, 120 74, 88 77" pathLength="1" />
          </svg>
          <p className={styles.hint}>
            {text.hint} <span aria-hidden="true">↓</span>
          </p>
        </div>

        {text.heads.map((head, index) => (
          <div key={head} className={styles.head} data-head="">
            <h2>{head}</h2>
            <p>{text.tails[index]}</p>
          </div>
        ))}
        {beat("about1")}
        {beat("about2", pill)}
        {beat("story1")}
        {beat("story2")}
        {beat("story3", pill)}
        {beat(
          "group",
          <NextLink className={styles.pill} href="/shop">
            {text.viewShop}
            <span aria-hidden="true">→</span>
          </NextLink>,
        )}
        <section className={`${styles.scene} ${styles.cards}`} data-beat="cards">
          <Ring className={styles.edge} />
          <ul>
            {text.deals.map((deal) => (
              <li key={deal.category}>
                <NextLink href={`/event/${deal.category}`} aria-label={deal.label}>
                  <strong>{deal.name}</strong>
                  <span>{deal.offer}</span>
                  <span>{deal.count}</span>
                  <i aria-hidden="true">→</i>
                </NextLink>
              </li>
            ))}
          </ul>
          <Ring className={styles.edge} />
        </section>

        <div className={styles.rule} aria-hidden="true">
          <Ring />
          <Ring />
        </div>
        <div className={`${styles.rule} ${styles.ruleLow}`} aria-hidden="true">
          <Ring />
          <Ring />
        </div>
        <NextLink href="/" className={styles.brand} aria-label={text.menu.home}>
          <Logo size={44} />
        </NextLink>
        <button
          type="button"
          className={styles.menu}
          aria-expanded={menu}
          aria-label={menu ? text.menu.close : text.menu.open}
          onClick={() => setMenu(!menu)}
        >
          <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
            <ellipse cx="50" cy="50" rx="48" ry="46" transform="rotate(18)" />
            <ellipse cx="50" cy="50" rx="47" ry="48.5" transform="rotate(-24)" />
            {menu ? (
              <path d="M39 39 L61 61 M61 39 L39 61" />
            ) : (
              <path d="M39 45 H55 M39 50 H64 M47 55 H59" />
            )}
          </svg>
        </button>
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
