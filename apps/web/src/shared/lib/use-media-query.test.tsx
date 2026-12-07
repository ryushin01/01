import { afterEach, expect, test } from "bun:test";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useMediaQuery } from "./use-media-query";

const original = window.matchMedia;

/** 조건이 맞는지를 바깥에서 바꿀 수 있는 가짜 matchMedia */
function fakeMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  window.matchMedia = (query: string) =>
    Object.assign(new EventTarget(), {
      media: query,
      get matches() {
        return matches;
      },
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    });
  return {
    set(next: boolean) {
      matches = next;
      for (const listener of listeners) listener();
    },
    count: () => listeners.size,
  };
}

function Probe() {
  return <p>{useMediaQuery("(min-width: 1001px)") ? "넓음" : "좁음"}</p>;
}

afterEach(() => {
  cleanup();
  window.matchMedia = original;
});

test("조건이 맞으면 true, 조건이 바뀌면 다시 그린다", () => {
  const media = fakeMatchMedia(true);
  render(<Probe />);
  expect(screen.getByText("넓음")).toBeDefined();
  act(() => media.set(false));
  expect(screen.getByText("좁음")).toBeDefined();
});

test("화면에서 빠지면 구독을 푼다", () => {
  const media = fakeMatchMedia(false);
  const view = render(<Probe />);
  expect(media.count()).toBe(1);
  view.unmount();
  expect(media.count()).toBe(0);
});
