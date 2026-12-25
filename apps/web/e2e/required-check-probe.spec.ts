/**
 * 임시 파일(#79, 병합 금지): E2E가 실패하면 main 필수 검사가 실패하고 병합이 막히는지 보려고 일부러 실패시킨다.
 * PR의 CI에서 확인한 뒤 다음 커밋에서 지운다.
 */
import { expect, test } from "@playwright/test";

test("필수 검사 확인용으로 일부러 실패한다(#79)", () => {
  expect("일부러 실패").toBe("성공");
});
