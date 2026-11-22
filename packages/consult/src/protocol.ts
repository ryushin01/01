import { z } from "zod";

/** 상담에서 쓰는 언어. 화면 언어(next-intl)와 같다. */
export const consultLocaleSchema = z.enum(["ko", "en"]);
export type ConsultLocale = z.infer<typeof consultLocaleSchema>;

/** 세션 ID: 브라우저가 만든 UUID 또는 영문·숫자·하이픈 8~64자 */
export const sessionIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9-]{8,64}$/, "세션 ID 형식이 올바르지 않습니다.");

/** 손님이 보내는 메시지(Socket.IO 이벤트 `consult:send`, MQTT `…/in` 토픽의 본문) */
export const clientMessageSchema = z.object({
  sessionId: sessionIdSchema,
  text: z.string().trim().min(1).max(500),
  locale: consultLocaleSchema.default("ko"),
});
export type ClientMessage = z.infer<typeof clientMessageSchema>;

/** 상담 응답에 함께 보내는 추천 상품 요약 */
export const productCardSchema = z.object({
  slug: z.string(),
  name: z.string(),
  price: z.number().int().nonnegative(),
  salePrice: z.number().int().nonnegative(),
});
export type ProductCard = z.infer<typeof productCardSchema>;

/** 화면에 보이는 대화 한 줄 */
export const chatMessageSchema = z.object({
  id: z.string(),
  sessionId: sessionIdSchema,
  role: z.enum(["user", "bot"]),
  text: z.string(),
  createdAt: z.string(),
  suggestions: z.array(z.string()).default([]),
  products: z.array(productCardSchema).default([]),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

/** MQTT 토픽. `+`·`#` 와일드카드가 섞이지 않게 세션 ID는 위 형식만 허용한다. */
export const mqttTopics = {
  inbound: (sessionId: string) => `01/consult/${sessionId}/in`,
  outbound: (sessionId: string) => `01/consult/${sessionId}/out`,
  inboundWildcard: "01/consult/+/in",
} as const;

/** `01/consult/<세션>/in`에서 세션 ID를 꺼낸다. 형식이 다르면 null */
export function sessionIdFromInboundTopic(topic: string): string | null {
  const match = /^01\/consult\/([A-Za-z0-9-]{8,64})\/in$/.exec(topic);
  return match?.[1] ?? null;
}

/** Socket.IO 이벤트 이름 */
export const socketEvents = {
  send: "consult:send",
  message: "consult:message",
  typing: "consult:typing",
} as const;
