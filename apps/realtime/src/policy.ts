/**
 * MQTT 권한 규칙. 브로커(server.ts)가 손님의 발행·구독 요청마다 이 함수로 허락할지 묻는다.
 * 규칙을 순수 함수로 떼어 두면 서버를 띄우지 않고도 테스트할 수 있다.
 */
import { sessionIdFromInboundTopic } from "@01/consult";

/**
 * 손님 MQTT 클라이언트는 자기 세션의 `01/consult/<세션>/in`에만 보낼 수 있다.
 * (남의 `…/out`에 직접 보내 봇인 척하는 것을 막는다.)
 */
export function canClientPublish(topic: string): boolean {
  return sessionIdFromInboundTopic(topic) !== null;
}

/**
 * 손님 MQTT 클라이언트는 세션 하나의 `…/out`만 구독할 수 있다.
 * `01/consult/+/out`·`#` 같은 와일드카드는 이 정규식에 맞지 않아 거부된다(남의 대화를 엿듣지 못하게).
 */
export function canClientSubscribe(topic: string): boolean {
  return /^01\/consult\/[A-Za-z0-9-]{8,64}\/out$/.test(topic);
}
