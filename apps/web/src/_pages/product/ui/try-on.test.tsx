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
const stopTrack = mock((): MediaStreamTrack[] => []);
class FakeStream extends MediaStream {
  override getTracks() {
    return stopTrack();
  }
}
const detector: FaceDetector = { findEyes: async () => null };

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
