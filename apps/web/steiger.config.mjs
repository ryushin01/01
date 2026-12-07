/**
 * Steiger: Feature-Sliced Design 구조 규칙(층 순서, 공개 API로만 가져오기 등)을 검사하는 도구의 설정.
 */
import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

/** FSD 구조 검사 (bun run lint:fsd) */
export default defineConfig([
  ...fsd.configs.recommended,
  {
    // Next.js의 app 폴더와 겹치지 않게 계층 이름을 _app, _pages로 씁니다.
    rules: { "fsd/typo-in-layer-name": "off" },
  },
  {
    // Next.js 라우트 폴더는 FSD 계층이 아닙니다.
    ignores: ["./src/app/**"],
  },
]);
