/**
 * 보안 헤더를 한 곳에서 정한다.
 * 서버 모드는 next.config.ts의 headers()가, 정적 데모는 빌드가 만든 out/_headers(Cloudflare Pages 형식)가 같은 값을 붙인다.
 *
 * CSP(Content-Security-Policy)는 "이 페이지가 어디에서 온 스크립트·그림·연결만 허용할지" 브라우저에 알려 주는 규칙이다.
 * 누군가 페이지에 나쁜 스크립트를 끼워 넣어도 허용 목록에 없으면 실행되지 않는다.
 */
export interface HeaderInput {
  // 개발 서버(next dev)면 화면 자동 갱신(HMR)·소스 맵용으로 eval과 ws:를 더 연다.
  dev: boolean;
  // 실시간 상담 서버 주소(NEXT_PUBLIC_REALTIME_URL·NEXT_PUBLIC_MQTT_URL). 없으면 undefined
  realtimeUrls: Array<string | undefined>;
}

/**
 * 상담 서버 주소에서 CSP에 넣을 출처를 만든다. http 주소는 웹소켓(ws) 출처도 함께 허용해야 연결된다.
 */
export function realtimeOrigins(urls: Array<string | undefined>): string[] {
  return (
    urls
      // `(value): value is string`은 타입 가드다. filter 뒤에는 undefined가 빠졌다고 TypeScript에 알려 준다.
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
      })
  );
}

/**
 * 모든 응답에 붙일 헤더 목록
 */
export function securityHeaders({ dev, realtimeUrls }: HeaderInput) {
  const csp = [
    // 기본: 우리 출처('self')에서 온 것만
    "default-src 'self'",
    // 'unsafe-inline': Next가 넣는 인라인 스크립트(인트로 판별 스크립트 등)를 허용
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    // three.js 셰이더와 Chakra(Emotion)의 인라인 스타일 때문에 필요
    "style-src 'self' 'unsafe-inline'",
    // 그림: 우리 출처 + data:·blob:(캔버스로 만든 그림)
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    // fetch·웹소켓 연결: 우리 출처 + 상담 서버
    `connect-src 'self' ${realtimeOrigins(realtimeUrls).join(" ")}${dev ? " ws:" : ""}`.trim(),
    // 웹 워커(TensorFlow.js가 쓸 수 있음)
    "worker-src 'self' blob:",
    // 다른 사이트가 이 사이트를 iframe에 넣지 못하게(클릭재킹 방지)
    "frame-ancestors 'none'",
    // <base> 태그로 주소 기준을 바꾸지 못하게, 폼은 우리 출처로만 보내게
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    // 브라우저가 파일 종류를 추측하지 않게
    { key: "X-Content-Type-Options", value: "nosniff" },
    // 다른 사이트로 갈 때 주소 전체가 아니라 출처만 알려 준다.
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // 오래된 브라우저용 iframe 차단(frame-ancestors와 같은 뜻)
    { key: "X-Frame-Options", value: "DENY" },
    // 카메라는 우리 출처만(선글라스 가상 착용), 마이크·위치는 모두 끔
    { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
    // 운영은 1년 동안 HTTPS로만 접속하게 한다. 개발 서버(http://localhost)에 남지 않게 dev에서는 빼고,
    // preload는 되돌리기 어려워 넣지 않는다.
    ...(dev
      ? []
      : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
  ];
}

/**
 * Cloudflare Pages `_headers` 파일 내용. 첫 줄 "/*"는 모든 경로, 아래 들여쓴 줄이 헤더다.
 */
export function pagesHeadersFile(input: HeaderInput): string {
  const lines = securityHeaders(input).map(({ key, value }) => `  ${key}: ${value}`);
  return `/*\n${lines.join("\n")}\n`;
}
