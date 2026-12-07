/**
 * 상품 그림 크게 보기 테스트: 버튼으로 대화상자를 열고, 원래 크기로 바꾸고, 닫는 흐름을 본다.
 */
import { afterEach, expect, test } from "bun:test";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/shared/testing";
import { ImageZoom } from "./image-zoom";

afterEach(cleanup);

test("크게 보기를 열어 원래 크기로 바꾸고 닫는다", async () => {
  const user = userEvent.setup();
  renderWithProviders(<ImageZoom src="/products/x.webp" name="오르빗" alt="오르빗 상품 이미지" />);

  // 처음에는 대화상자가 닫혀 있다.
  expect(screen.queryByRole("dialog")).toBeNull();
  await user.click(screen.getByRole("button", { name: "오르빗 그림 크게 보기" }));

  const dialog = screen.getByRole("dialog", { name: "오르빗 그림" });
  expect(dialog).toBeTruthy();
  expect(screen.getByRole("img", { name: "오르빗 상품 이미지" })).toBeTruthy();

  // 원래 크기 ↔ 화면에 맞추기 버튼은 눌림 상태를 알린다.
  const toggle = screen.getByRole("button", { name: "원래 크기로 보기" });
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  await user.click(toggle);
  expect(screen.getByRole("button", { name: "화면에 맞추기" }).getAttribute("aria-pressed")).toBe(
    "true",
  );

  await user.click(screen.getByRole("button", { name: "닫기" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
