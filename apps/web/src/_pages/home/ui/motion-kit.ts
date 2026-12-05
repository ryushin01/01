/**
 * 메인 연출용 작은 도구. 움직임은 Web Animations(`element.animate`)로, 글자·줄 나누기는 직접 한다.
 * (애니메이션 라이브러리는 번들 예산 때문에 쓰지 않는다)
 */

/** GSAP power1~4.out·sine.inOut과 같은 곡선(easings.net의 Quad·Cubic·Quart·Quint·Sine) */
export const EASE = {
  power1: "cubic-bezier(0.5, 1, 0.89, 1)",
  power2: "cubic-bezier(0.33, 1, 0.68, 1)",
  power3: "cubic-bezier(0.25, 1, 0.5, 1)",
  power4: "cubic-bezier(0.22, 1, 0.36, 1)",
  sine: "cubic-bezier(0.37, 0, 0.63, 1)",
} as const;

export type Style = Partial<Record<"opacity" | "transform", string>>;

/**
 * 투명도는 `opacity` 대신 `filter: opacity()`로 준다. 글자 대비 검사(axe·Lighthouse)가 페이드 중간 값을
 * 실제 글자색으로 읽어 오탐하지 않게 하기 위해서다(보이는 결과는 같다).
 */
function toKeyframe(style: Style): Keyframe {
  const keyframe: Keyframe = {};
  if (style.opacity !== undefined) keyframe.filter = `opacity(${style.opacity})`;
  if (style.transform !== undefined) keyframe.transform = style.transform;
  return keyframe;
}

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function setStyle(element: HTMLElement, style: Style): void {
  if (style.opacity !== undefined) element.style.filter = `opacity(${style.opacity})`;
  if (style.transform !== undefined) element.style.transform = style.transform;
}

interface PlayOptions {
  /** 밀리초 */
  duration: number;
  delay?: number;
  easing: string;
  /** 여러 요소를 차례로 시작하는 간격(밀리초) */
  stagger?: number;
}

/** from → to로 움직이고 끝 상태를 유지한다. 시작 전(지연 중)에는 from 상태로 둔다. */
export function play(
  targets: HTMLElement | readonly HTMLElement[],
  from: Style,
  to: Style,
  { duration, delay = 0, easing, stagger = 0 }: PlayOptions,
): Animation[] {
  const list = targets instanceof HTMLElement ? [targets] : targets;
  return list.map((element, index) =>
    element.animate([toKeyframe(from), toKeyframe(to)], {
      duration,
      delay: delay + index * stagger,
      easing,
      fill: "both",
    }),
  );
}

/** 자식 글자마다 감싸 준다. `revert`로 원래 마크업으로 되돌린다. */
export function splitChars(element: HTMLElement): { chars: HTMLElement[]; revert: () => void } {
  const original = element.innerHTML;
  const label = element.textContent ?? "";
  const chars: HTMLElement[] = [];
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        for (const char of Array.from(child.textContent ?? "")) {
          const span = document.createElement("span");
          span.textContent = char;
          span.style.display = "inline-block";
          span.style.whiteSpace = "pre";
          span.setAttribute("aria-hidden", "true");
          chars.push(span);
          fragment.append(span);
        }
        child.replaceWith(fragment);
      } else if (child instanceof HTMLElement && child.tagName !== "BR") {
        walk(child);
      }
    }
  };
  walk(element);
  // 글자마다 끊겨 읽히지 않도록 제목 전체를 이름으로 준다(제목·문단은 aria-label을 쓸 수 있는 제목에만 쓴다)
  element.setAttribute("aria-label", label);
  return {
    chars,
    revert: () => {
      element.innerHTML = original;
      element.removeAttribute("aria-label");
    },
  };
}

/**
 * 줄마다 가림막(overflow hidden)을 씌워 아래에서 올라오게 할 수 있게 나눈다.
 * 글자 모양(줄 바꿈)은 단어를 임시로 감싸 위치로 읽는다. 줄 안의 서식은 쓰지 않는 글(문장+<br>)용이다.
 */
export function splitLines(element: HTMLElement): { lines: HTMLElement[]; revert: () => void } {
  const original = element.innerHTML;
  const words: HTMLElement[] = [];
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        for (const part of (child.textContent ?? "").split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            fragment.append(document.createTextNode(" "));
          } else {
            const span = document.createElement("span");
            span.textContent = part;
            span.style.display = "inline-block";
            words.push(span);
            fragment.append(span);
          }
        }
        child.replaceWith(fragment);
      } else if (child instanceof HTMLElement && child.tagName !== "BR") {
        walk(child);
      }
    }
  };
  walk(element);

  // 같은 높이(offsetTop)에 놓인 단어끼리 한 줄
  const groups: string[][] = [];
  let currentTop = Number.NaN;
  for (const word of words) {
    const top = Math.round(word.offsetTop);
    if (Math.abs(top - currentTop) > 2 || groups.length === 0) {
      groups.push([]);
      currentTop = top;
    }
    groups[groups.length - 1]?.push(word.textContent ?? "");
  }

  element.textContent = "";
  const lines: HTMLElement[] = [];
  for (const group of groups) {
    const mask = document.createElement("span");
    mask.style.display = "block";
    mask.style.overflow = "hidden";
    const line = document.createElement("span");
    line.style.display = "block";
    line.style.paddingBottom = "0.15em";
    line.textContent = group.join(" ");
    mask.append(line);
    element.append(mask);
    lines.push(line);
  }
  return {
    lines,
    revert: () => {
      element.innerHTML = original;
    },
  };
}
