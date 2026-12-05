import { afterEach, beforeEach, expect, test } from "bun:test";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CourtZeroIntro, INTRO_DONE_EVENT, INTRO_STORAGE_KEY } from "./court-zero-intro";

const LABELS = { label: "01 시작 화면", start: "START", skip: "연출 건너뛰기", about: "01 소개" };

function mountPage() {
  const page = document.createElement("main");
  page.setAttribute("data-home-page", "");
  document.body.append(page);
  return page;
}

beforeEach(() => {
  sessionStorage.clear();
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
  render(<CourtZeroIntro {...LABELS} />);
  expect(screen.getByRole("dialog", { name: "01 시작 화면" })).toBeDefined();
  expect(screen.getByText("COURT")).toBeDefined();
  expect(page.hasAttribute("inert")).toBe(true);
  expect(document.documentElement.style.overflow).toBe("hidden");
});

test("건너뛰기를 누르면 바로 닫히고 본 기록을 남기며 메인 시작을 알린다", async () => {
  document.documentElement.setAttribute("data-intro", "play");
  const page = mountPage();
  let done = 0;
  window.addEventListener(INTRO_DONE_EVENT, () => {
    done += 1;
  });
  render(<CourtZeroIntro {...LABELS} />);
  await userEvent.click(screen.getByRole("button", { name: "연출 건너뛰기" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.documentElement.getAttribute("data-intro")).toBe("done");
  expect(sessionStorage.getItem(INTRO_STORAGE_KEY)).toBe("1");
  expect(page.hasAttribute("inert")).toBe(false);
  expect(done).toBe(1);
});

test("Escape로도 건너뛴다", async () => {
  document.documentElement.setAttribute("data-intro", "play");
  mountPage();
  render(<CourtZeroIntro {...LABELS} />);
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("이미 봤거나 동작 줄이기이면(data-intro=done) 아무것도 그리지 않고 메인 시작만 알린다", () => {
  document.documentElement.setAttribute("data-intro", "done");
  mountPage();
  let done = 0;
  window.addEventListener(INTRO_DONE_EVENT, () => {
    done += 1;
  });
  render(<CourtZeroIntro {...LABELS} />);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(done).toBe(1);
});

test("가만히 두면 약 4초 연출 뒤 조각이 흩어지며 자동으로 메인으로 넘어간다", async () => {
  document.documentElement.setAttribute("data-intro", "play");
  mountPage();
  render(<CourtZeroIntro {...LABELS} />);
  expect(screen.getByRole("dialog")).toBeDefined();
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5300));
  });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.documentElement.getAttribute("data-intro")).toBe("done");
}, 10_000);
