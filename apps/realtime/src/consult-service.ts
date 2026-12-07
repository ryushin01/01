/**
 * 손님 메시지 한 건을 처리하는 순수 로직. Socket.IO와 MQTT가 이 함수 하나를 함께 쓴다
 * (전송 방식이 달라도 "검사 → 봇의 답 만들기"는 같다).
 */
import { PRODUCTS } from "@01/catalog";
import { type ChatMessage, type ClientMessage, clientMessageSchema, replyTo } from "@01/consult";

/**
 * 처리 결과. `ok`로 갈리는 구별된 유니온이라, `if (!result.ok) return` 뒤에는 TypeScript가 성공 쪽 칸만 있다고 안다.
 */
export type ConsultResult =
  | { ok: true; request: ClientMessage; user: ChatMessage; bot: ChatMessage }
  | { ok: false; error: string };

/**
 * 손님 메시지를 검사하고 봇의 답을 만든다.
 * `raw: unknown`은 "무엇이 올지 모른다"는 타입이다. any와 달리 검사하기 전에는 쓸 수 없어 안전하다.
 * `now`를 인자로 받는 까닭은 테스트에서 시각을 고정하려는 것이다.
 */
export function handleConsultMessage(raw: unknown, now: Date = new Date()): ConsultResult {
  // safeParse는 실패해도 예외를 던지지 않고 `{ success: false }`를 돌려준다.
  const parsed = clientMessageSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid-message" };
  const request = parsed.data;
  // 답은 @01/consult의 규칙이 만든다(브라우저 안 봇과 같은 함수).
  const reply = replyTo(request.text, request.locale, PRODUCTS);
  const createdAt = now.toISOString();
  return {
    ok: true,
    request,
    // 손님이 보낸 말(대화창에 그대로 보여 줄 줄)
    user: {
      id: crypto.randomUUID(),
      sessionId: request.sessionId,
      role: "user",
      text: request.text,
      createdAt,
      suggestions: [],
      products: [],
    },
    // 봇의 답(이어서 물을 질문과 추천 상품 포함)
    bot: {
      id: crypto.randomUUID(),
      sessionId: request.sessionId,
      role: "bot",
      text: reply.text,
      createdAt,
      suggestions: reply.suggestions,
      products: reply.products,
    },
  };
}

/**
 * 글자를 JSON으로 읽는다. 형식이 틀리면 예외 대신 null을 돌려줘 서버가 죽지 않는다.
 */
export function parseJson(payload: Buffer | string): unknown {
  try {
    return JSON.parse(payload.toString());
  } catch {
    return null;
  }
}
