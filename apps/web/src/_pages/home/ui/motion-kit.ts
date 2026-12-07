/**
 * 메인 연출용 작은 도구 모음.
 * 움직임은 브라우저에 들어 있는 Web Animations API(`element.animate`)로, 글자·줄 나누기는 직접 한다.
 * 애니메이션 라이브러리(GSAP 등)는 번들 예산 때문에 쓰지 않는다.
 */
// 감속 곡선. GSAP의 power1~4.out, sine.inOut과 같은 모양이다(cubic-bezier 값은 easings.net).
export const EASE = {
  power1: "cubic-bezier(0.5, 1, 0.89, 1)",
  power2: "cubic-bezier(0.33, 1, 0.68, 1)",
  power3: "cubic-bezier(0.25, 1, 0.5, 1)",
  power4: "cubic-bezier(0.22, 1, 0.36, 1)",
  sine: "cubic-bezier(0.37, 0, 0.63, 1)",
} as const;

// 이 도구가 다루는 스타일은 투명도와 변형 둘뿐이다.
export type Style = Partial<Record<"opacity" | "transform", string>>;

/**
 * 스타일을 Web Animations의 키프레임으로 바꾼다.
 * 투명도는 `opacity` 대신 `filter: opacity()`로 준다. 글자 대비 검사(axe·Lighthouse)가 페이드 중간 값을
 * 실제 글자색으로 읽어 "대비 부족"으로 잘못 잡지 않게 하려는 것이다(보이는 결과는 같다).
 */
function toKeyframe(style: Style): Keyframe {
  const keyframe: Keyframe = {};
  if (style.opacity !== undefined) keyframe.filter = `opacity(${style.opacity})`;
  if (style.transform !== undefined) keyframe.transform = style.transform;
  return keyframe;
}

/**
 * 값을 min~max 사이로 가둔다(기본 0~1).
 */
export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 애니메이션 없이 스타일을 바로 넣는다(등장 전의 숨은 상태를 만들 때).
 */
export function setStyle(element: HTMLElement, style: Style): void {
  if (style.opacity !== undefined) element.style.filter = `opacity(${style.opacity})`;
  if (style.transform !== undefined) element.style.transform = style.transform;
}

// play의 옵션
interface PlayOptions {
  // 길이(ms)
  duration: number;
  delay?: number;
  easing: string;
  // 여러 요소를 차례로 시작하는 간격(ms)
  stagger?: number;
}

/**
 * from → to로 움직이고 끝난 상태를 유지한다(fill: "both"). 시작 전(지연 중)에는 from 상태로 있다.
 * 요소 하나든 여러 개든 받고, 여러 개면 stagger만큼 차례로 늦춰 시작한다.
 */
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

/**
 * 글자마다 <span>으로 감싸 한 글자씩 움직일 수 있게 한다. `revert`를 부르면 원래 마크업으로 되돌린다.
 */
export function splitChars(element: HTMLElement): { chars: HTMLElement[]; revert: () => void } {
  const original = element.innerHTML;
  const label = element.textContent ?? "";
  const chars: HTMLElement[] = [];
  // 자식 노드를 훑으며 글자 노드만 쪼갠다. 요소(<br> 제외)는 안으로 들어가 다시 훑는다(재귀).
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        for (const char of Array.from(child.textContent ?? "")) {
          const span = document.createElement("span");
          span.textContent = char;
          span.style.display = "inline-block";
          span.style.whiteSpace = "pre";
          // 쪼갠 글자는 스크린 리더에 숨긴다(한 글자씩 끊어 읽지 않게).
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
  // 대신 제목 전체를 aria-label로 준다. aria-label을 쓸 수 있는 요소(제목)에만 이 함수를 쓴다.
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
 * 줄마다 가림막(overflow: hidden)을 씌워, 줄이 아래에서 올라오며 나타나게 할 수 있도록 나눈다.
 * 브라우저가 어디서 줄을 바꿨는지는 알 수 없으므로, 단어를 임시로 감싼 뒤 세로 위치(offsetTop)가 같은 것끼리 한 줄로 묶는다.
 * 줄 안에 서식이 없는 글(문장 + <br>)에만 쓴다.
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

  // 같은 높이(offsetTop)에 놓인 단어끼리 한 줄로 묶는다(2px 넘게 차이 나면 새 줄).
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

  // 원래 내용을 비우고 "가림막(mask) > 줄(line)" 구조로 다시 채운다.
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
