/**
 * 서울 시각 "HH:MM". 서버가 어느 나라에 있든(UTC일 수 있다) 서울 기준으로 맞춘다.
 * `now`의 기본값이 `new Date()`라 평소에는 인자 없이 부르고, 테스트에서는 고정한 시각을 넘긴다.
 */
export function seoulTime(now: Date = new Date(), locale: "ko" | "en" = "ko"): string {
  return new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Seoul",
  }).format(now);
}
