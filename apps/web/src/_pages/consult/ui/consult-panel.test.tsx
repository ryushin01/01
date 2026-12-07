/**
 * 상담 대화창 컴포넌트 테스트.
 * Testing Library의 원칙: 구현(상태·클래스 이름)이 아니라 "사용자가 보는 것"을 검사한다.
 * 요소는 역할과 이름으로 찾는다(getByRole("button", { name: "보내기" })). 스크린 리더가 찾는 방식과 같다.
 * userEvent는 실제 사용자처럼 클릭·입력한다.
 */
import { afterEach, expect, test } from "bun:test";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/shared/testing";
import { ConsultPanel } from "./consult-panel";

// 테스트가 끝날 때마다 그린 화면을 치운다.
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

test("실시간 서버가 없으면 빈 대화창 대신 데모 대화를 먼저 보여 준다", async () => {
  renderWithProviders(<ConsultPanel socketUrl={null} mqttUrl={null} />);
  const log = screen.getByRole("log", { name: "대화 내용" });
  await waitFor(() => expect(log.textContent).toContain("선물용 반지 추천해 주세요"));
  await waitFor(() => expect(log.textContent).toContain("이런 상품은 어떠세요?"), {
    timeout: 6000,
  });
});

test("Socket.IO 서버에 연결할 수 없으면 안내하고 데모 대화·브라우저 봇으로 대신한다", async () => {
  const user = userEvent.setup();
  renderWithProviders(<ConsultPanel socketUrl="http://127.0.0.1:9" mqttUrl={null} />);
  await waitFor(
    () => expect(screen.getByRole("status").textContent).toContain("연결할 수 없습니다"),
    { timeout: 5000 },
  );
  const log = screen.getByRole("log", { name: "대화 내용" });
  await waitFor(() => expect(log.textContent).toContain("선물용 반지 추천해 주세요"));
  await user.type(screen.getByRole("textbox", { name: "메시지" }), "반품하고 싶어요");
  await user.click(screen.getByRole("button", { name: "보내기" }));
  await waitFor(() => expect(log.textContent).toContain("7일 안에"), { timeout: 6000 });
});
