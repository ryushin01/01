/**
 * 보안 헤더(한 곳에서 정의). 서버 모드는 next.config.ts의 headers()가, 정적 데모는 빌드가 만든
 * out/_headers(Cloudflare Pages 형식)가 같은 값을 붙인다.
 * three.js 셰이더와 Chakra(Emotion)의 인라인 스타일 때문에 style-src에 'unsafe-inline'을 둔다.
 */
export interface HeaderInput {
  /** 개발 서버(next dev)면 HMR·소스 맵용으로 eval·ws:를 더 연다. */
  dev: boolean;
  /** 실시간 상담 서버 주소(NEXT_PUBLIC_REALTIME_URL·NEXT_PUBLIC_MQTT_URL) */
  realtimeUrls: Array<string | undefined>;
}

export function realtimeOrigins(urls: Array<string | undefined>): string[] {
  return urls
    .filter((value): value is string => Boolean(value))
    .flatMap((url) => {
      const parsed = new URL(url);
      const ws =
        parsed.protocol === "https:"
          ? "wss:"
          : parsed.protocol === "http:"
            ? "ws:"
            : parsed.protocol;
      return [parsed.origin, `${ws}//${parsed.host}`];
    });
}

export function securityHeaders({ dev, realtimeUrls }: HeaderInput) {
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${realtimeOrigins(realtimeUrls).join(" ")}${dev ? " ws:" : ""}`.trim(),
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  ];
}

/** Cloudflare Pages `_headers` 파일 내용(모든 경로에 같은 헤더) */
export function pagesHeadersFile(input: HeaderInput): string {
  const lines = securityHeaders(input).map(({ key, value }) => `  ${key}: ${value}`);
  return `/*\n${lines.join("\n")}\n`;
}
