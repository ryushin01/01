/**
 * 메인의 따라다니는 커서 테스트. 조건(마우스가 있는 넓은 화면)에 따라 그리는지와, 마우스를 따라가는지.
 */
import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { HomeCursor } from "./home-cursor";

// 테스트가 바꾼 matchMedia를 끝나고 되돌리려고 원래 것을 기억해 둔다.
const original = window.matchMedia;

/**
 * 미디어 쿼리 결과를 정해 주는 가짜 matchMedia(happy-dom에는 화면 크기·마우스 유무가 없다).
 */
function matchMediaReturning(matches: boolean) {
  window.matchMedia = (query: string) =>
    Object.assign(new EventTarget(), {
      media: query,
      matches,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
    });
}

afterEach(() => {
  cleanup();
  window.matchMedia = original;
});

test("마우스가 없거나 동작 줄이기가 켜진 화면에는 커서 조각을 그리지 않는다", () => {
  // 고치기 전에는 조건이 안 맞아도 요소가 남아, 넓은 화면 + 동작 줄이기에서 왼쪽 위에 흰 사각형이 보였다.
  matchMediaReturning(false);
  const { container } = render(<HomeCursor />);
  expect(container.firstChild).toBeNull();
});

test("마우스가 있는 넓은 화면에서는 커서 조각이 마우스를 따라간다", async () => {
  matchMediaReturning(true);
  const { container } = render(<HomeCursor />);
  const cursor = container.firstElementChild;
  if (!(cursor instanceof HTMLElement)) throw new Error("커서 요소가 없다");
  document.dispatchEvent(new MouseEvent("mousemove", { clientX: 120, clientY: 80 }));
  await new Promise((done) => requestAnimationFrame(() => done(null)));
  expect(cursor.style.transform).toContain("translate(112px, 72px)");
});
