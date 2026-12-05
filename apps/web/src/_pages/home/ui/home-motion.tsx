"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { INTRO_DONE_EVENT } from "./court-zero-intro";
import { clamp, EASE, play, setStyle, splitChars, splitLines } from "./motion-kit";

/** 가로 스크롤 장식이 끝에서 멈추는 위치(px). LokAI 값을 그대로 쓴다. */
const HSCROLL_IMAGE_END = [-1750, -2500, -1400, -2250, -2000];

function all<T extends Element>(root: ParentNode, selector: string): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

interface Trigger {
  done: boolean;
  /** 화면에 들어왔는지 */
  hit: () => boolean;
  run: () => void;
}

/**
 * 메인 화면의 연출 전부: 부드러운 스크롤(Lenis), 히어로 등장, 가로 스크롤, 겹쳐 쌓이는 카드,
 * 줄 단위 등장, 바닥글 드러내기. 화면은 서버가 그려 두고 여기서는 켜기만 한다.
 * 동작 줄이기에서는 스크롤에 묶인 가로 이동·카드 쌓기만 남기고 나머지 움직임은 건너뛴다.
 * 스크롤에 묶인 값은 스크롤 때마다 한 번에 계산하고, 한 번만 켜는 연출은 화면에 들어올 때 켠다.
 */
export function HomeMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-home-page]");
    const footer = document.querySelector<HTMLElement>("[data-footer]");
    if (!root) return;

    const html = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.innerWidth <= 1000;
    const cleanups: (() => void)[] = [];
    const triggers: Trigger[] = [];
    const scrubs: (() => void)[] = [];
    const measures: (() => void)[] = [];
    let cancelled = false;
    let heroPlayed = false;

    // ── 부드러운 스크롤 ──
    if (!reduced) {
      const lenis = new Lenis({
        autoRaf: true,
        duration: mobile ? 1.4 : 1.2,
        easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
        lerp: mobile ? 0.04 : 0.1,
        wheelMultiplier: mobile ? 0.8 : 1,
        smoothWheel: true,
      });
      cleanups.push(() => lenis.destroy());
    }

    /** 요소의 위쪽이 화면 높이의 fraction 안으로 들어왔을 때 한 번 켠다. */
    const whenTop = (element: Element, fraction: number, run: () => void) => {
      triggers.push({
        done: false,
        hit: () => element.getBoundingClientRect().top <= window.innerHeight * fraction,
        run,
      });
    };

    // ── 바닥글: 페이지가 끝나면 뒤에서 드러나도록 페이지 아래 여백을 바닥글 높이만큼 둔다 ──
    measures.push(() => {
      if (footer) root.style.marginBottom = `${footer.offsetHeight}px`;
    });

    // ── 히어로 ──
    const title = root.querySelector<HTMLElement>("[data-hero='title']");
    const icon = root.querySelector<HTMLElement>("[data-hero='icon']");
    const tags = all<HTMLElement>(root, "[data-hero='tag']");
    const sub = root.querySelector<HTMLElement>("[data-hero='sub']");
    const cta = root.querySelector<HTMLElement>("[data-hero='cta']");
    const chat = root.querySelector<HTMLElement>("[data-hero='chat']");
    let chars: HTMLElement[] = [];
    const rise = { opacity: "0", transform: "translateY(30px)" };
    const settled = { opacity: "1", transform: "translateY(0)" };
    if (!reduced) {
      if (title) {
        const split = splitChars(title);
        chars = split.chars;
        cleanups.push(split.revert);
        for (const char of chars) setStyle(char, { transform: "translateY(120%)" });
      }
      if (icon) setStyle(icon, { opacity: "0" });
      for (const element of [sub, cta, chat]) {
        if (element) setStyle(element, rise);
      }
      for (const tag of tags) setStyle(tag, { opacity: "0", transform: "translateX(20px)" });
    }
    root.setAttribute("data-ready", "1");

    const startHero = () => {
      if (heroPlayed || reduced) return;
      heroPlayed = true;
      measure();
      const delay = 100;
      const charStagger = 80;
      play(
        chars,
        { transform: "translateY(120%)" },
        { transform: "translateY(0)" },
        { duration: 800, stagger: charStagger, delay, easing: EASE.power4 },
      );
      if (icon) {
        play(
          icon,
          { opacity: "0" },
          { opacity: "1" },
          {
            duration: 800,
            delay: delay + Math.max(0, chars.length - 1) * charStagger + 800,
            easing: EASE.power2,
          },
        );
      }
      play(
        tags,
        { opacity: "0", transform: "translateX(20px)" },
        { opacity: "1", transform: "translateX(0)" },
        { duration: 800, stagger: 100, delay: delay + 1000, easing: EASE.power3 },
      );
      if (sub)
        play(sub, rise, settled, { duration: 1000, delay: delay + 1500, easing: EASE.power4 });
      if (cta)
        play(cta, rise, settled, { duration: 1000, delay: delay + 1800, easing: EASE.power4 });
      if (chat)
        play(chat, rise, settled, { duration: 1000, delay: delay + 1200, easing: EASE.power4 });
    };
    window.addEventListener(INTRO_DONE_EVENT, startHero);
    cleanups.push(() => window.removeEventListener(INTRO_DONE_EVENT, startHero));

    // ── 가로 스크롤 ──
    const hscroll = root.querySelector<HTMLElement>("[data-hscroll]");
    const scroller = root.querySelector<HTMLElement>("[data-hscroll-scroll]");
    const spacer = root.querySelector<HTMLElement>("[data-hscroll-spacer]");
    const headline = root.querySelector<HTMLElement>("[data-hscroll-headline]");
    const heroSection = root.querySelector<HTMLElement>("[data-hero-section]");
    const bigTitle = root.querySelector<HTMLElement>("[data-hscroll-title]");
    const highlight = root.querySelector<HTMLElement>("[data-highlight]");

    if (hscroll && scroller && spacer) {
      if (headline && heroSection && !reduced) {
        const split = splitLines(headline);
        cleanups.push(split.revert);
        const from = { transform: "translateY(100%)" };
        for (const line of split.lines) setStyle(line, from);
        triggers.push({
          done: false,
          hit: () => heroSection.getBoundingClientRect().bottom <= window.innerHeight * 0.2,
          run: () =>
            play(
              split.lines,
              from,
              { transform: "translateY(0)" },
              {
                duration: 850,
                stagger: 80,
                easing: EASE.power3,
              },
            ),
        });
      }
      if (bigTitle && !reduced) {
        const split = splitChars(bigTitle);
        cleanups.push(split.revert);
        const count = split.chars.length;
        split.chars.forEach((char, index) => {
          char.animate([{ transform: "translateY(0)" }, { transform: "translateY(12px)" }], {
            duration: 1500,
            delay: (index / count) * 3000,
            iterations: Number.POSITIVE_INFINITY,
            direction: "alternate",
            easing: EASE.sine,
          });
        });
      }

      // 세로 스크롤을 가로 이동으로 바꾼다(스페이서 5% 지점이 맨 위에 올 때 시작, 95% 지점이 맨 아래에 올 때 끝)
      const images = all<HTMLElement>(root, "[data-hscroll-img]");
      let distance = 0;
      measures.push(() => {
        distance = Math.max(0, scroller.scrollWidth - window.innerWidth);
      });
      scrubs.push(() => {
        const rect = spacer.getBoundingClientRect();
        const range = rect.height * 0.9 - window.innerHeight;
        const progress = range > 0 ? clamp(-(rect.top + rect.height * 0.05) / range) : 0;
        scroller.style.transform = `translateX(${-distance * progress}px)`;
        images.forEach((image, index) => {
          image.style.transform = `translateX(${(HSCROLL_IMAGE_END[index] ?? -2000) * progress}px)`;
        });
      });

      // 마우스가 가까이 오면 장식이 살짝 밀려난다(부드럽게 따라감)
      if (!reduced && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const current = images.map(() => ({ x: 0, y: 0 }));
        const target = images.map(() => ({ x: 0, y: 0 }));
        let frame = 0;
        const step = () => {
          let moving = false;
          images.forEach((image, index) => {
            const now = current[index];
            const goal = target[index];
            if (!now || !goal) return;
            now.x += (goal.x - now.x) * 0.06;
            now.y += (goal.y - now.y) * 0.06;
            if (Math.abs(goal.x - now.x) > 0.01 || Math.abs(goal.y - now.y) > 0.01) moving = true;
            image.style.translate = `${now.x}% ${now.y}%`;
          });
          frame = moving ? requestAnimationFrame(step) : 0;
        };
        const onMove = (event: MouseEvent) => {
          images.forEach((image, index) => {
            const goal = target[index];
            if (!goal) return;
            const rect = image.getBoundingClientRect();
            const dx = event.clientX - (rect.left + rect.width / 2);
            const dy = event.clientY - (rect.top + rect.height / 2);
            const gap = Math.hypot(dx, dy);
            if (gap < 300 && gap > 0) {
              const amount = (1 - gap / 300) * 25;
              goal.x = (dx / gap) * amount;
              goal.y = (dy / gap) * amount;
            } else {
              goal.x = 0;
              goal.y = 0;
            }
          });
          if (!frame) frame = requestAnimationFrame(step);
        };
        hscroll.addEventListener("mousemove", onMove);
        cleanups.push(() => {
          hscroll.removeEventListener("mousemove", onMove);
          cancelAnimationFrame(frame);
        });
      }

      // 한 문장 강조 구역이 올라오면 고정된 가로 스크롤 장면을 숨긴다
      if (highlight) {
        scrubs.push(() => {
          const hidden = highlight.getBoundingClientRect().top <= window.innerHeight;
          // 보일 때는 값을 비워 둔다(인트로 동안 본문 전체를 가리는 visibility를 덮어쓰지 않게)
          hscroll.style.visibility = hidden ? "hidden" : "";
        });
      }
    }

    // ── 겹쳐 쌓이는 카드(쌓기는 CSS sticky, 뒤 카드가 올라오는 만큼 작아지고 흐려진다) ──
    const cards = all<HTMLElement>(root, "[data-card]");
    cards.forEach((card, index) => {
      const next = cards[index + 1];
      if (next && !reduced) {
        let last = -1;
        scrubs.push(() => {
          const progress = clamp(
            (window.innerHeight - next.getBoundingClientRect().top) / window.innerHeight,
          );
          if (progress === last) return;
          last = progress;
          card.style.transform = `scale(${1 - 0.2 * progress})`;
          card.style.filter = progress > 0 ? `blur(${6 * progress}px)` : "";
          card.style.setProperty("--after-opacity", String(progress));
        });
      }
      if (!reduced) {
        const parts = ["[data-card-header]", "[data-card-img]", "[data-card-copy]"]
          .map((selector) => card.querySelector<HTMLElement>(selector))
          .filter((part): part is HTMLElement => part !== null);
        const from = { opacity: "0", transform: "translateY(35px)" };
        for (const part of parts) setStyle(part, from);
        whenTop(card, 0.8, () =>
          play(parts, from, settled, { duration: 750, stagger: 120, easing: EASE.power2 }),
        );
      }
    });

    if (!reduced) {
      // ── 줄 단위 등장(글꼴이 준비된 뒤에 나눈다) ──
      const reveal = async () => {
        await document.fonts.ready;
        await new Promise((done) => setTimeout(done, 80));
        if (cancelled) return;
        for (const wrapper of all<HTMLElement>(root, "[data-reveal-copy]")) {
          const targets =
            wrapper.dataset.revealCopy === "children" ? Array.from(wrapper.children) : [wrapper];
          const lines: HTMLElement[] = [];
          for (const target of targets) {
            if (!(target instanceof HTMLElement)) continue;
            const split = splitLines(target);
            cleanups.push(split.revert);
            lines.push(...split.lines);
          }
          const from = { transform: "translateY(100%)" };
          for (const line of lines) setStyle(line, from);
          whenTop(wrapper, 0.75, () =>
            play(
              lines,
              from,
              { transform: "translateY(0)" },
              {
                duration: 850,
                stagger: 80,
                easing: EASE.power3,
              },
            ),
          );
        }
        measure();
      };
      void reveal();

      const sectionLink = root.querySelector<HTMLElement>("[data-section-link]");
      if (sectionLink) {
        const from = { opacity: "0", transform: "translateY(30px)" };
        setStyle(sectionLink, from);
        whenTop(sectionLink.parentElement ?? sectionLink, 0.75, () =>
          play(sectionLink, from, settled, { duration: 1000, delay: 1200, easing: EASE.power3 }),
        );
      }
      for (const element of all<HTMLElement>(root, "[data-fade-in]")) {
        setStyle(element, rise);
        whenTop(element, 0.8, () =>
          play(element, rise, settled, { duration: 800, easing: EASE.power3 }),
        );
      }
      const picks = all<HTMLElement>(root, "[data-pick]");
      const grid = root.querySelector<HTMLElement>("[data-picks-grid]");
      if (picks.length && grid) {
        const from = { opacity: "0", transform: "translateY(40px)" };
        for (const pick of picks) setStyle(pick, from);
        if (window.matchMedia("(max-width: 800px)").matches) {
          for (const pick of picks) {
            whenTop(pick, 0.85, () =>
              play(pick, from, settled, { duration: 700, easing: EASE.power3 }),
            );
          }
        } else {
          whenTop(grid, 0.75, () =>
            play(picks, from, settled, { duration: 800, stagger: 150, easing: EASE.power3 }),
          );
        }
      }
      if (footer) {
        const texts = all<HTMLElement>(footer, "[data-footer-text] > *");
        const from = { transform: "translateY(110%)" };
        for (const text of texts) setStyle(text, from);
        triggers.push({
          done: false,
          hit: () => root.getBoundingClientRect().bottom <= window.innerHeight + 1,
          run: () =>
            play(
              texts,
              from,
              { transform: "translateY(0)" },
              {
                duration: 700,
                stagger: 80,
                easing: EASE.power2,
              },
            ),
        });
      }
    }

    // ── 스크롤·크기 변화마다 계산 ──
    function tick() {
      for (const scrub of scrubs) scrub();
      for (const trigger of triggers) {
        if (!trigger.done && trigger.hit()) {
          trigger.done = true;
          trigger.run();
        }
      }
    }
    function measure() {
      for (const run of measures) run();
      tick();
    }
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", measure);
    cleanups.push(() => {
      window.removeEventListener("scroll", tick);
      window.removeEventListener("resize", measure);
    });
    measure();
    if (html.getAttribute("data-intro") === "done") startHero();

    // 글꼴이 자리 잡으면 가로 스크롤 길이를 다시 잰다
    void document.fonts.ready.then(() => {
      if (!cancelled) measure();
    });

    return () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
      root.style.marginBottom = "";
      root.removeAttribute("data-ready");
    };
  }, []);

  return null;
}
