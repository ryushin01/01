/**
 * 선글라스 가상 착용 테스트. 카메라와 얼굴 인식기를 가짜로 바꿔 버튼 흐름(켜기 · 끄기 · 권한 거부 · 오류)을 본다.
 */
import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/shared/testing";
import type { FaceDetector } from "../lib/face-detector";
import type { GlassesSpec } from "../lib/glasses";
import { TryOn } from "./try-on";

const spec: GlassesSpec = {
  kind: "sunglasses",
  shape: "round",
  frame: "#0d0d0f",
  frameClarity: 0,
  lens: "#141414",
  accent: "gold",
  thickness: 1,
};

/** 테스트 환경은 트랙을 만들 수 없어, 카메라를 멈출 때 부르는 getTracks 호출로 확인한다 */
// mock: 불린 횟수와 인자를 기록하는 가짜 함수. "카메라를 멈췄는지"를 확인하는 데 쓴다.
const stopTrack = mock((): MediaStreamTrack[] => []);
class FakeStream extends MediaStream {
  override getTracks() {
    return stopTrack();
  }
}
// 얼굴을 찾지 못하는 가짜 인식기(TryOn의 load prop으로 넘긴다)
const detector: FaceDetector = { findEyes: async () => null };

/**
 * navigator.mediaDevices.getUserMedia를 가짜로 바꾼다(성공하는 카메라 또는 권한 거부).
 */
function setCamera(getUserMedia: () => Promise<MediaStream>) {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
}

beforeEach(() => {
  stopTrack.mockClear();
  HTMLMediaElement.prototype.play = () => Promise.resolve();
});
afterEach(cleanup);

test("버튼을 누르기 전에는 카메라를 켜지 않는다", () => {
  const getUserMedia = mock(() => Promise.reject(new Error("호출되면 안 됨")));
  setCamera(getUserMedia);
  renderWithProviders(<TryOn spec={spec} name="루나 라운드" load={async () => detector} />);
  expect(screen.getByRole("heading", { name: "카메라로 착용해 보기" })).toBeTruthy();
  expect(screen.getByText(/어디에도 보내거나 저장하지 않습니다/)).toBeTruthy();
  expect(getUserMedia).not.toHaveBeenCalled();
});

test("카메라를 켜면 얼굴을 찾고, 끄면 카메라를 멈춘다", async () => {
  const user = userEvent.setup();
  setCamera(async () => new FakeStream());
  renderWithProviders(<TryOn spec={spec} name="루나 라운드" load={async () => detector} />);
  await user.click(screen.getByRole("button", { name: "카메라 켜고 써 보기" }));
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toBe("얼굴을 화면 가운데에 맞춰 주세요."),
  );
  await user.click(screen.getByRole("button", { name: "카메라 끄기" }));
  expect(stopTrack).toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "카메라 켜고 써 보기" })).toBeTruthy();
});

test("카메라 권한을 거부하면 허용 방법을 알려 준다", async () => {
  const user = userEvent.setup();
  setCamera(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
  renderWithProviders(<TryOn spec={spec} name="루나 라운드" load={async () => detector} />);
  await user.click(screen.getByRole("button", { name: "카메라 켜고 써 보기" }));
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toContain("브라우저 설정에서 카메라를 허용"),
  );
});

test("모델을 불러오지 못하면 카메라를 끄고 오류를 알린다", async () => {
  const user = userEvent.setup();
  setCamera(async () => new FakeStream());
  renderWithProviders(
    <TryOn spec={spec} name="루나 라운드" load={() => Promise.reject(new Error("없음"))} />,
  );
  await user.click(screen.getByRole("button", { name: "카메라 켜고 써 보기" }));
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toContain("카메라를 켜지 못했습니다"),
  );
  expect(stopTrack).toHaveBeenCalled();
});
