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
