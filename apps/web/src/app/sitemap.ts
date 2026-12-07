/**
 * `/sitemap.xml`을 만든다(검색 엔진에 알려 주는 화면 주소 목록).
 */
import { sitemap } from "@/_app";

export default sitemap;

// 빌드 때 한 번 만든다(정적 내보내기도 같은 파일을 쓴다).
export const dynamic = "force-static";
