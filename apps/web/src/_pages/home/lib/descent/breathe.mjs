/**
 * 무거운 계산 사이에 화면과 입력에 자리를 내준다. 로딩 원이 끊기지 않고 건너뛰기가 바로 눌리게 하려는 것이다.
 * 한 번에 이어서 도는 시간을 짧게 묶고, 그보다 덜 지났으면 그냥 지나간다.
 */
const SLICE_MS = 24;
let last = 0;

export const due = () => performance.now() - last > SLICE_MS;

export async function breathe() {
  if (!due()) return;
  await new Promise((done) => setTimeout(done));
  last = performance.now();
}
