import createBundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./src/shared/config/security-headers";

const withNextIntl = createNextIntlPlugin("./src/shared/i18n/request.ts");
// `ANALYZE=true`일 때만 켜진다(bun run analyze). 평소 빌드 결과는 그대로다.
const withBundleAnalyzer = createBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
  openAnalyzer: false,
});

const isDev = process.env.NODE_ENV !== "production";

/**
 * 공개 데모(NEXT_PUBLIC_DEMO가 비었거나 "1", src/shared/config/env.ts와 같은 해석)는 서버 없이 정적으로 내보낸다(out/).
 * - 서버 액션·서버 DB 대신 같은 이름의 `*.demo.ts(x)` 파일(브라우저 데모 DB)을 먼저 고른다(resolveExtensions).
 * - 서버 전용 라우트(`route.server.ts`, Better Auth)는 서버 모드에서만 라우트로 친다(pageExtensions).
 * - 영어판은 DEMO_LOCALE=en으로 한 번 더 빌드해 /en 아래에 둔다(scripts/build.ts).
 * - 보안 헤더는 정적 호스트가 붙인다(빌드가 만든 out/_headers, Cloudflare Pages).
 * NEXT_PUBLIC_DEMO=0이면 지금까지처럼 Better Auth + PGlite 서버로 빌드한다.
 */
const isDemo = process.env.NEXT_PUBLIC_DEMO !== "0";
const isEnglishDemo = isDemo && process.env.DEMO_LOCALE === "en";
const DEFAULT_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"];
const DEMO_EXTENSIONS = [".demo.tsx", ".demo.ts"];

const nextConfig: NextConfig = {
  ...(isDemo
    ? {
        output: "export",
        basePath: isEnglishDemo ? "/en" : undefined,
        turbopack: { resolveExtensions: [...DEMO_EXTENSIONS, ...DEFAULT_EXTENSIONS] },
        // 번들 분석(ANALYZE=true, webpack)도 같은 파일을 고르게 한다.
        webpack: (config: { resolve: { extensions: string[] } }) => {
          config.resolve.extensions = [...DEMO_EXTENSIONS, ...config.resolve.extensions];
          return config;
        },
      }
    : { pageExtensions: ["tsx", "ts", "jsx", "js", "server.ts"] }),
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
    // 상품 이미지는 미리 줄여 둔 WebP라 이미지 최적화 서버를 쓰지 않는다(정적 내보내기도 같은 주소).
    unoptimized: true,
  },
  // 정적 데모는 이 설정을 쓰지 못해 빌드가 같은 값으로 out/_headers를 만든다(scripts/build.ts).
  headers: isDemo
    ? undefined
    : async () => [
        {
          source: "/(.*)",
          headers: securityHeaders({
            dev: isDev,
            realtimeUrls: [process.env.NEXT_PUBLIC_REALTIME_URL, process.env.NEXT_PUBLIC_MQTT_URL],
          }),
        },
      ],
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
