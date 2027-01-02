/**
 * 첫 방문 인트로 테스트: 대화상자로 뜨는지, 건너뛰기·Escape, 끝까지 내려가면 스토어로 가는지,
 * 다시 온 사람에게는 짧게 보이는지, 이미 봤거나 동작 줄이기면 뜨지 않는지.
 * happy-dom에는 그래픽 장치가 없어 그림으로 대신하는 쪽이 돈다.
 */
import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { introRegion } from "@/shared/config";

const push = mock((_href: string) => {});
mock.module("next/navigation", () => ({ useRouter: () => ({ push }) }));

const { DescentIntro, INTRO_BOOT_SCRIPT, INTRO_DONE_EVENT, INTRO_SEEN_KEY, INTRO_STORAGE_KEY } =
  await import("./descent-intro");

const TEXT = {
  region: introRegion(null),
  label: "01 시작 화면",
  title: "01 제로원",
  line: "궤도 위의 패션 편집숍",
  hint: "아래로 굴리기",
  skip: "건너뛰기",
  place: "서울, 광화문",
  route: "구름 아래 매장으로 내려갑니다",
  source: "지도 © OpenStreetMap 기여자",
  enter: "스토어로 들어갑니다",
};

// 메인 본문 자리. 인트로가 이 요소에 inert를 거는지 보려는 것이다.
function mountPage() {
  const page = document.createElement("main");
  page.setAttribute("data-home-page", "");
  document.body.append(page);
  return page;
}

function countDone() {
  const seen = { times: 0 };
  window.addEventListener(
    INTRO_DONE_EVENT,
    () => {
      seen.times += 1;
    },
    { once: true },
  );
  return seen;
}

const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)));

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  push.mockClear();
  document.documentElement.removeAttribute("data-intro");
  document.documentElement.style.overflow = "";
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

test("첫 방문: 인트로가 대화상자로 뜨고 본문은 inert이다", () => {
  document.documentElement.setAttribute("data-intro", "play");
  const page = mountPage();
  render(<DescentIntro {...TEXT} />);
  expect(screen.getByRole("dialog", { name: "01 시작 화면" })).toBeDefined();
  expect(screen.getByRole("heading", { name: "01 제로원" })).toBeDefined();
  expect(page.hasAttribute("inert")).toBe(true);
  expect(document.documentElement.style.overflow).toBe("hidden");
});

test("건너뛰기를 누르면 바로 메인이 열리고 본 기록을 남긴다", async () => {
  document.documentElement.setAttribute("data-intro", "play");
  const page = mountPage();
  const done = countDone();
  render(<DescentIntro {...TEXT} />);
  await userEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.documentElement.getAttribute("data-intro")).toBe("done");
  expect(sessionStorage.getItem(INTRO_STORAGE_KEY)).toBe("1");
  expect(localStorage.getItem(INTRO_SEEN_KEY)).toBe("1");
  expect(page.hasAttribute("inert")).toBe(false);
  expect(document.documentElement.style.overflow).toBe("");
  expect(done.times).toBe(1);
  expect(push).not.toHaveBeenCalled();
});

test("Escape로도 건너뛴다", async () => {
  document.documentElement.setAttribute("data-intro", "play");
  mountPage();
  render(<DescentIntro {...TEXT} />);
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("끝까지 내려가면 메인을 거치지 않고 스토어로 들어간다", async () => {
  document.documentElement.setAttribute("data-intro", "play");
  mountPage();
  render(<DescentIntro {...TEXT} />);
  const dialog = screen.getByRole("dialog");
  Object.defineProperty(dialog, "scrollHeight", { value: 2000 });
  Object.defineProperty(dialog, "clientHeight", { value: 1000 });
  dialog.scrollTop = 1000;
  // 3·2·1 세 박자가 끝나야 장면이 움직인다.
  await wait(6000);
  expect(push).toHaveBeenCalledTimes(1);
  expect(push).toHaveBeenCalledWith("/shop");
  expect(sessionStorage.getItem(INTRO_STORAGE_KEY)).toBe("1");
}, 12_000);

test("다른 날 다시 온 사람에게는 원만 짧게 채워지고 메인으로 넘어간다", async () => {
  document.documentElement.setAttribute("data-intro", "short");
  mountPage();
  render(<DescentIntro {...TEXT} />);
  expect(screen.getByRole("dialog")).toBeDefined();
  await wait(2600);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(push).not.toHaveBeenCalled();
}, 8000);

test("이미 봤거나 동작 줄이기이면 아무것도 그리지 않고 메인 시작만 알린다", () => {
  document.documentElement.setAttribute("data-intro", "done");
  mountPage();
  const done = countDone();
  render(<DescentIntro {...TEXT} />);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(done.times).toBe(1);
});

test("판별 스크립트: 처음이면 play, 다른 날 다시 오면 short, 같은 탭이면 done", () => {
  const boot = () => {
    new Function(INTRO_BOOT_SCRIPT)();
    return document.documentElement.getAttribute("data-intro");
  };
  expect(boot()).toBe("play");
  localStorage.setItem(INTRO_SEEN_KEY, "1");
  expect(boot()).toBe("short");
  sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
  expect(boot()).toBe("done");
});

test("React가 붙기 전에 누른 Escape도 인트로를 건너뛴다", () => {
  new Function(INTRO_BOOT_SCRIPT)();
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(document.documentElement.getAttribute("data-intro")).toBe("done");
  render(<DescentIntro {...TEXT} />);
  expect(screen.queryByRole("dialog")).toBeNull();
});
