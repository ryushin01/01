/**
 * FSD의 맨 위 층 `_app`의 공개 API. 앱 전체를 감싸는 것(레이아웃, 검색 엔진용 파일)만 둔다.
 * (폴더 이름 앞의 밑줄은 Next.js의 `app/` 폴더와 헷갈리지 않게 하려는 것이다. 밑줄로 시작하는 폴더는 Next가 라우트로 보지 않는다.)
 */
export { generateRootMetadata, RootLayout, rootViewport } from "./layouts/root-layout";
export { SiteLayout } from "./layouts/site-layout";
export { manifest, robots, sitemap } from "./seo";
