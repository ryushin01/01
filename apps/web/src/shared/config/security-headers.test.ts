/**
 * 보안 헤더 테스트: CSP 내용, 카메라 권한, 상담 서버 출처, Cloudflare Pages용 _headers 파일 형식.
 */
import { expect, test } from "bun:test";
import { pagesHeadersFile, securityHeaders } from "./security-headers";

test("운영 헤더: 카메라는 이 사이트만(선글라스 가상 착용), eval은 열지 않는다", () => {
  const headers = new Map(
    securityHeaders({ dev: false, realtimeUrls: [] }).map((item) => [item.key, item.value]),
  );
  expect(headers.get("Permissions-Policy")).toBe("camera=(self), microphone=(), geolocation=()");
  expect(headers.get("Content-Security-Policy")).not.toContain("unsafe-eval");
  expect(headers.get("Content-Security-Policy")).toContain("connect-src 'self';");
  expect(headers.get("X-Frame-Options")).toBe("DENY");
  const [dev] = securityHeaders({ dev: true, realtimeUrls: [] });
  expect(dev?.value).toContain("'unsafe-eval'");
  expect(dev?.value).toContain("connect-src 'self'  ws:");
});

test("실시간 상담 서버 주소가 있으면 그 출처와 웹소켓 출처를 연결 허용에 더한다", () => {
  const [csp] = securityHeaders({
    dev: false,
    realtimeUrls: ["https://chat.example.com/socket", undefined, "ws://localhost:4002"],
  });
  expect(csp?.value).toContain(
    "connect-src 'self' https://chat.example.com wss://chat.example.com ws://localhost:4002 ws://localhost:4002",
  );
});

test("정적 데모의 _headers는 서버 모드와 같은 헤더를 모든 경로(/*)에 붙인다", () => {
  const file = pagesHeadersFile({ dev: false, realtimeUrls: [] });
  const lines = file.trimEnd().split("\n");
  expect(lines[0]).toBe("/*");
  expect(lines.slice(1)).toEqual(
    securityHeaders({ dev: false, realtimeUrls: [] }).map(({ key, value }) => `  ${key}: ${value}`),
  );
});
