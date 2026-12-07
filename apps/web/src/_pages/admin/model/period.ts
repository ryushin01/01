/**
 * 관리 화면의 집계 기간. 주소의 `?days=`로 고르고(새로 고침·공유가 그대로 된다), 모르는 값이면 30일.
 */
export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];

export function parsePeriod(value: string | null | undefined): Period {
  return PERIODS.find((days) => String(days) === value) ?? 30;
}
