/**
 * 루트 레이아웃(모든 화면을 감싸는 <html>·<body>).
 * Next.js App Router에서는 `app/` 폴더의 파일 이름이 약속이다: layout.tsx는 틀, page.tsx는 화면, not-found.tsx는 404.
 * 이 프로젝트는 FSD 구조라 `app/`의 파일은 실제 코드를 갖지 않고 `_app`·`_pages`에서 만든 것을 다시 내보내기만 한다.
 */
import { generateRootMetadata, RootLayout, rootViewport } from "@/_app";

// generateMetadata: <title>·설명·공유 그림 같은 <head> 정보를 만드는 함수(Next가 이 이름을 찾아 부른다)
export const generateMetadata = generateRootMetadata;
// viewport: 브라우저 주소창 색(themeColor) 등
export const viewport = rootViewport;
// 기본 내보내기(default)가 이 경로의 레이아웃 컴포넌트다.
export default RootLayout;
