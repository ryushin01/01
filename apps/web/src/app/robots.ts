/**
 * `/robots.txt`를 만든다(검색 로봇에게 어디를 읽어도 되는지 알려 주는 파일).
 */
import { robots } from "@/_app";

export default robots;

// 빌드 때 한 번 만든다(정적 내보내기도 같은 파일을 쓴다).
export const dynamic = "force-static";
