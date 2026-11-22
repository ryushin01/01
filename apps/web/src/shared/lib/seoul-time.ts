/** 서울 시각 "HH:MM" */
export function seoulTime(now: Date = new Date(), locale: "ko" | "en" = "ko"): string {
  return new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Seoul",
  }).format(now);
}
