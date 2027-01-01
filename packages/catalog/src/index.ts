/**
 * @01/catalog 패키지의 정문(공개 API).
 * 웹(apps/web)과 실시간 서버(apps/realtime)는 `import { PRODUCTS } from "@01/catalog"`처럼 이 파일로만 가져온다.
 * `export * from`은 "그 파일이 내보낸 것을 전부 다시 내보낸다"는 뜻이라, 안쪽 파일 구조를 바꿔도 쓰는 쪽은 고칠 필요가 없다.
 */
// 관리자가 고친 이름·정가를 상품 목록에 얹기
export * from "./edits";
// 가격 계산·상품 찾기·페이지 나누기·원화 표기
export * from "./pricing";
// 상품 48개 목록(코드가 곧 데이터베이스다)
export * from "./products";
// 규칙 기반 추천
export * from "./recommend";
// 상품의 모양(zod 스키마)과 타입
export * from "./schema";
