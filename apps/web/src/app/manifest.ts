/**
 * `/manifest.webmanifest`를 만든다(홈 화면에 추가할 때 쓰는 앱 이름·아이콘·색).
 */
import { manifest } from "@/_app";

export default manifest;

// 요청마다 만들지 않고 빌드 때 한 번 만든다. 정적 내보내기(공개 데모)는 이 설정이 있어야 파일로 나온다.
export const dynamic = "force-static";
