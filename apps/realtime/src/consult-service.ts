import { PRODUCTS } from "@01/catalog";
import { type ChatMessage, type ClientMessage, clientMessageSchema, replyTo } from "@01/consult";

export type ConsultResult =
  | { ok: true; request: ClientMessage; user: ChatMessage; bot: ChatMessage }
  | { ok: false; error: string };

/** 손님 메시지를 검증하고 챗봇 응답을 만든다. Socket.IO와 MQTT가 함께 쓴다. */
export function handleConsultMessage(raw: unknown, now: Date = new Date()): ConsultResult {
  const parsed = clientMessageSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid-message" };
  const request = parsed.data;
  const reply = replyTo(request.text, request.locale, PRODUCTS);
  const createdAt = now.toISOString();
  return {
    ok: true,
    request,
    user: {
      id: crypto.randomUUID(),
      sessionId: request.sessionId,
      role: "user",
      text: request.text,
      createdAt,
      suggestions: [],
      products: [],
    },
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

export function parseJson(payload: Buffer | string): unknown {
  try {
    return JSON.parse(payload.toString());
  } catch {
    return null;
  }
}
