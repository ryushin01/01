/**
 * @01/consult 패키지의 정문. 상담의 "말 주고받는 약속"과 "봇이 답하는 규칙"을 담는다.
 * 웹(브라우저 안 상담 봇)과 실시간 서버(Socket.IO·MQTT)가 같은 코드를 쓰므로 어느 쪽으로 연결돼도 답이 같다.
 */
// 상담 봇의 응답 규칙
export * from "./bot";
// 메시지 모양(zod), MQTT 토픽·Socket.IO 이벤트 이름
export * from "./protocol";
// 답을 단어 단위로 흘려보내기
export * from "./stream";
