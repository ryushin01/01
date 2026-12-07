/**
 * shared/seo의 공개 API: 검색 엔진에 화면을 알리는 도구(메타데이터, 구조화 데이터, sitemap·robots·manifest)
 */
export { type JsonLd, productJsonLd, serializeJsonLd, websiteJsonLd } from "./json-ld";
export { JsonLdScript } from "./json-ld-script";
export { pageMetadata } from "./page-metadata";
export {
  buildManifest,
  buildRobots,
  buildSitemap,
  PRIVATE_PATHS,
  PUBLIC_PATHS,
  type SitemapEntry,
} from "./routes";
