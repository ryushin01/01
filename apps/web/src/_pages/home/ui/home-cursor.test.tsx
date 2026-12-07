import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { HomeCursor } from "./home-cursor";

const original = window.matchMedia;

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
