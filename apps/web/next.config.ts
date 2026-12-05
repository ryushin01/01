import createBundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/shared/i18n/request.ts");
// `ANALYZE=true`일 때만 켜진다(bun run analyze). 평소 빌드 결과는 그대로다.
const withBundleAnalyzer = createBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
  openAnalyzer: false,
});

// 보안 헤더. three.js 셰이더와 Chakra(Emotion)의 인라인 스타일 때문에 style-src에 'unsafe-inline'을 둔다.
const realtimeOrigins = [process.env.NEXT_PUBLIC_REALTIME_URL, process.env.NEXT_PUBLIC_MQTT_URL]
  .filter((value): value is string => Boolean(value))
  .flatMap((url) => {
    const parsed = new URL(url);
    const ws =
      parsed.protocol === "https:" ? "wss:" : parsed.protocol === "http:" ? "ws:" : parsed.protocol;
    return [parsed.origin, `${ws}//${parsed.host}`];
  });

const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${realtimeOrigins.join(" ")}${isDev ? " ws:" : ""}`.trim(),
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // next dev가 AGENTS.md에 영어 안내 블록을 넣지 않게 끕니다. AGENTS.md는 한국어로 손으로 관리합니다.
  agentRules: false,
  // PGlite는 자기 WASM·데이터 파일을 패키지 폴더에서 읽으므로 번들하지 않는다.
  serverExternalPackages: ["@electric-sql/pglite"],
  transpilePackages: ["@01/catalog", "@01/consult"],
  experimental: {
    optimizePackageImports: ["@chakra-ui/react", "react-icons"],
  },
  images: {
    // 상품 이미지는 미리 줄여 둔 WebP라 Vercel 이미지 최적화를 쓰지 않는다(무료 한도 보호).
    unoptimized: true,
  },
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
      ],
    },
  ],
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
