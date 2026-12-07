/**
 * 스타일 추천 설문 테스트: 고르지 않고 제출하면 오류가, 고르면 추천 결과가 보이는지.
 */
import { afterEach, expect, test } from "bun:test";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/shared/testing";
import { StyleQuiz } from "./style-quiz";

afterEach(cleanup);

test("자리·스타일을 고르지 않으면 오류를, 고르면 추천을 보여 준다", async () => {
  const user = userEvent.setup();
  renderWithProviders(<StyleQuiz />);
  await user.click(screen.getByRole("button", { name: "추천 받기" }));
  expect(await screen.findByText("자리를 골라 주세요.")).toBeDefined();
  expect(screen.getByText("스타일을 하나 이상 골라 주세요.")).toBeDefined();

  await user.click(screen.getByRole("radio", { name: "결혼식" }));
  await user.click(screen.getByRole("checkbox", { name: "클래식" }));
  await user.click(screen.getByRole("button", { name: "추천 받기" }));
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: /추천 결과 \d+개/ })).toBeDefined(),
  );
});

test("처음부터 기본 예산(30만 원 이하)이 골라져 보인다", () => {
  // 고치기 전에는 기본 예산이 추천에는 쓰이는데 어느 라디오도 골라져 보이지 않았다(기본값이 숫자라 라디오 값(글자)과 맞지 않음).
  renderWithProviders(<StyleQuiz />);
  const budget = screen.getByRole("radio", { name: /300,000 이하/ });
  if (!(budget instanceof HTMLInputElement)) throw new Error("예산 라디오가 없다");
  expect(budget.checked).toBe(true);
});
