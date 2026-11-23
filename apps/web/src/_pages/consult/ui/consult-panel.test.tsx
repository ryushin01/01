import { afterEach, expect, test } from "bun:test";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/shared/testing";
import { ConsultPanel } from "./consult-panel";

afterEach(cleanup);

test("실시간 서버 주소가 없으면 브라우저 안 상담 봇이 답한다", async () => {
  const user = userEvent.setup();
  renderWithProviders(<ConsultPanel socketUrl={null} mqttUrl={null} />);
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toContain("브라우저 안 상담 봇"),
  );
  await user.type(screen.getByRole("textbox", { name: "메시지" }), "반품하고 싶어요");
  await user.click(screen.getByRole("button", { name: "보내기" }));
  const log = screen.getByRole("log", { name: "대화 내용" });
  await waitFor(() => expect(log.textContent).toContain("7일 안에"), { timeout: 2000 });
});

test("답은 단어 단위로 점진적으로 보이고 흘리는 동안 로그가 aria-busy이다", async () => {
  const user = userEvent.setup();
  renderWithProviders(<ConsultPanel socketUrl={null} mqttUrl={null} />);
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toContain("브라우저 안 상담 봇"),
  );
  await user.type(screen.getByRole("textbox", { name: "메시지" }), "반품하고 싶어요");
  await user.click(screen.getByRole("button", { name: "보내기" }));
  const log = screen.getByRole("log", { name: "대화 내용" });
  await waitFor(() => expect(log.getAttribute("aria-busy")).toBe("true"), { timeout: 2000 });
  await waitFor(() => expect(log.getAttribute("aria-busy")).toBe("false"), { timeout: 6000 });
  expect(log.textContent).toContain("7일 안에");
});
