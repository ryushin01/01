/**
 * 대시보드 차트의 눈금 계산(순수 함수). 차트 그리기(admin-charts.tsx)와 따로 두어 테스트하기 쉽게 한다.
 */

/**
 * 가장 큰 값을 덮는 "보기 좋은" 위쪽 끝과 눈금. 눈금 간격은 1·2·5 × 10의 거듭제곱 가운데 하나다.
 * 예: 최댓값 1,234,000, 눈금 4칸 → 간격 500,000, 끝 1,500,000, 눈금 [0, 500000, 1000000, 1500000]
 * 값이 모두 0이면 끝을 1로 둬 0으로 나누는 일을 막는다.
 */
export function niceScale(max: number, count = 4): { top: number; ticks: number[] } {
  if (max <= 0) return { top: 1, ticks: [0, 1] };
  const rough = max / count;
  // 10의 거듭제곱 단위(rough가 34000이면 10000)
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 5, 10].map((unit) => unit * magnitude).find((value) => value >= rough) ?? rough;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = 0; value <= top; value += step) ticks.push(value);
  return { top, ticks };
}

/**
 * 날짜가 많을 때 x축에 이름을 붙일 칸의 번호. 처음과 끝은 늘 넣고, 사이는 고르게 최대 `limit`개 안팎.
 */
export function labelIndexes(length: number, limit = 7): number[] {
  if (length <= limit) return Array.from({ length }, (_, index) => index);
  const every = Math.ceil((length - 1) / (limit - 1));
  const indexes: number[] = [];
  for (let index = 0; index < length - 1; index += every) indexes.push(index);
  // 마지막 칸과 바로 앞 이름이 겹치지 않게, 너무 가까우면 앞 것을 뺀다.
  const last = indexes.at(-1);
  if (last !== undefined && length - 1 - last < every / 2) indexes.pop();
  indexes.push(length - 1);
  return indexes;
}
