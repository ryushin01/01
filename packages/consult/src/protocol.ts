/**
 * 상담 프로토콜: 웹과 서버가 주고받는 메시지의 모양과 이름.
 * 네트워크로 받은 값은 믿을 수 없으므로(아무나 아무 값이나 보낼 수 있다) 모두 zod로 검사한 뒤에 쓴다.
 */
import * as z from "zod/mini";

// 상담에서 쓰는 언어. 화면 언어(next-intl)와 같다.
export const consultLocaleSchema = z.enum(["ko", "en"]);
export type ConsultLocale = z.infer<typeof consultLocaleSchema>;

// 세션 ID: 브라우저가 만든 UUID 또는 영문·숫자·하이픈 8~64자.
// 이 값이 MQTT 토픽 이름에 들어가므로 `+`·`#`·`/` 같은 글자가 섞이면 남의 대화를 엿볼 수 있다. 그래서 글자 종류를 좁게 막는다.
export const sessionIdSchema = z
  .string()
  .check(z.regex(/^[A-Za-z0-9-]{8,64}$/, "세션 ID 형식이 올바르지 않습니다."));

// 손님이 보내는 메시지(Socket.IO 이벤트 `consult:send`, MQTT `…/in` 토픽의 본문)
export const clientMessageSchema = z.object({
  sessionId: sessionIdSchema,
  // 앞뒤 공백을 떼고(trim) 1~500자. 빈 메시지와 지나치게 긴 메시지를 막는다.
  text: z.string().check(z.trim(), z.minLength(1), z.maxLength(500)),
  // 언어를 안 보내면 한국어로 본다(default).
  locale: z._default(consultLocaleSchema, "ko"),
});
export type ClientMessage = z.infer<typeof clientMessageSchema>;

// 상담 응답에 함께 보내는 추천 상품 요약(대화창의 상품 링크)
export const productCardSchema = z.object({
  slug: z.string(),
  name: z.string(),
  price: z.int().check(z.nonnegative()),
  salePrice: z.int().check(z.nonnegative()),
});
export type ProductCard = z.infer<typeof productCardSchema>;

// 화면에 보이는 대화 한 줄
export const chatMessageSchema = z.object({
  // 메시지마다 고유한 값. 같은 메시지를 두 번 받아도 한 번만 보이게 하는 데 쓴다.
  id: z.string(),
  sessionId: sessionIdSchema,
  // 누가 말했는지: 손님(user) 또는 봇(bot)
  role: z.enum(["user", "bot"]),
  text: z.string(),
  // 보낸 시각(ISO 8601 문자열. Date 객체는 JSON으로 보낼 수 없어 문자열로 둔다)
  createdAt: z.string(),
  // 이어서 물어볼 만한 질문과 추천 상품. 없으면 빈 배열로 채워 화면이 `?.` 없이 쓸 수 있다.
  suggestions: z._default(z.array(z.string()), []),
  products: z._default(z.array(productCardSchema), []),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

// MQTT 토픽(메시지를 주고받는 "채널 이름"). 손님은 자기 세션의 in에 보내고 out만 듣는다.
export const mqttTopics = {
  inbound: (sessionId: string) => `01/consult/${sessionId}/in`,
  outbound: (sessionId: string) => `01/consult/${sessionId}/out`,
  // 서버만 쓰는 구독: 모든 세션의 in을 한 번에 듣는다(`+`는 한 단계 와일드카드).
  inboundWildcard: "01/consult/+/in",
} as const;

/**
 * `01/consult/<세션>/in`에서 세션 ID를 꺼낸다. 형식이 다르면 null.
 * 정규식의 괄호 `( … )`가 꺼낼 부분이고 `match[1]`이 그 값이다. `?.`와 `??`로 "안 맞으면 null"을 한 줄에 쓴다.
 */
export function sessionIdFromInboundTopic(topic: string): string | null {
  const match = /^01\/consult\/([A-Za-z0-9-]{8,64})\/in$/.exec(topic);
  return match?.[1] ?? null;
}

// Socket.IO 이벤트 이름. 글자를 여기저기 직접 쓰면 오타가 나도 모르므로 한 곳에 모은다.
export const socketEvents = {
  send: "consult:send",
  message: "consult:message",
  typing: "consult:typing",
} as const;
