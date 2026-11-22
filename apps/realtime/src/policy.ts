import { sessionIdFromInboundTopic } from "@01/consult";

/** 손님 MQTT 클라이언트는 자기 세션의 `…/in`에만 보낼 수 있다. */
export function canClientPublish(topic: string): boolean {
  return sessionIdFromInboundTopic(topic) !== null;
}

/** 손님 MQTT 클라이언트는 세션 하나의 `…/out`만 구독할 수 있다(와일드카드 금지). */
export function canClientSubscribe(topic: string): boolean {
  return /^01\/consult\/[A-Za-z0-9-]{8,64}\/out$/.test(topic);
}
