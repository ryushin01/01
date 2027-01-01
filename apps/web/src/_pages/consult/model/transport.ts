/**
 * 상담 "전송 방식" 셋을 같은 모양으로 감싼다: Socket.IO, MQTT, 그리고 서버 없이 도는 브라우저 안 봇.
 * 화면은 어느 방식인지 몰라도 connect·send·close만 부르면 된다(전략 패턴).
 * socket.io-client와 mqtt 라이브러리는 그 방식을 고른 뒤에만 `import()`로 받아, 쓰지 않는 손님의 번들을 키우지 않는다.
 */
import { PRODUCTS, type Product } from "@01/catalog";
import {
  type ChatMessage,
  type ClientMessage,
  type ConsultLocale,
  chatMessageSchema,
  mqttTopics,
  replyTo,
  socketEvents,
} from "@01/consult";

// 전송 방식의 이름
export type TransportKind = "socket" | "mqtt" | "local";

// 모든 전송 방식이 지키는 모양
export interface ConsultTransport {
  readonly kind: TransportKind;
  // 연결한다. 시간 안에 안 되면 거부(reject)한다.
  connect(): Promise<void>;
  send(message: ClientMessage): void;
  close(): void;
}

// 전송 방식이 화면에 알려 주는 일: 새 메시지가 왔다 / 상대가 입력 중이다
export interface TransportHandlers {
  onMessage: (message: ChatMessage) => void;
  onTyping: (typing: boolean) => void;
}

// 연결을 기다리는 최대 시간(ms). 넘으면 브라우저 안 봇으로 바꾼다.
export const CONNECT_TIMEOUT_MS = 3000;

/**
 * 대화 한 줄을 만든다. `extra`로 일부 칸(추천 상품 등)만 덮어쓸 수 있다(Partial = 일부 칸만 있어도 됨).
 */
function makeMessage(
  request: ClientMessage,
  role: "user" | "bot",
  text: string,
  extra?: Partial<ChatMessage>,
): ChatMessage {
  return {
    id: crypto.randomUUID(),
    sessionId: request.sessionId,
    role,
    text,
    createdAt: new Date().toISOString(),
    suggestions: [],
    products: [],
    ...extra,
  };
}

/**
 * 데모 대화: 실시간 서버가 없거나 닿지 않을 때 빈 대화창 대신 보여 주는 예시 한 쌍(질문 → 봇의 답).
 * 답은 브라우저 안 봇과 같은 규칙(@01/consult)으로 만들고, id를 고정해 다시 그려도 겹쳐 들어가지 않는다.
 */
export function demoConversation(
  sessionId: string,
  locale: ConsultLocale,
  question: string,
  catalog: readonly Product[] = PRODUCTS,
): ChatMessage[] {
  const request: ClientMessage = { sessionId, text: question, locale };
  const reply = replyTo(question, locale, catalog);
  const createdAt = new Date().toISOString();
  return [
    { ...makeMessage(request, "user", question), id: "demo-question", createdAt },
    {
      ...makeMessage(request, "bot", reply.text, {
        suggestions: reply.suggestions,
        products: reply.products,
      }),
      id: "demo-answer",
      createdAt,
    },
  ];
}

/**
 * 브라우저 안 상담 봇: 서버 없이(오프라인에서도) 같은 응답 규칙으로 답한다.
 * 손님 말 → "입력 중" → 잠깐 뒤(delayMs) 봇의 답 순서로, 실제 서버와 같은 경험을 준다.
 */
// catalog: 답하는 순간의 상품 목록을 주는 함수(대화 중에 관리자가 가격을 고쳐도 새 값으로 답한다)
export function createLocalTransport(
  handlers: TransportHandlers,
  delayMs = 500,
  catalog: () => readonly Product[] = () => PRODUCTS,
): ConsultTransport {
  // 걸어 둔 타이머를 모아 둔다. 화면을 떠날 때(close) 모두 취소해 사라진 화면에 답을 넣지 않게 한다.
  const timers = new Set<ReturnType<typeof setTimeout>>();
  return {
    kind: "local",
    // 연결할 서버가 없으므로 바로 성공
    connect: async () => {},
    send(request) {
      handlers.onMessage(makeMessage(request, "user", request.text));
      handlers.onTyping(true);
      const timer = setTimeout(() => {
        timers.delete(timer);
        const reply = replyTo(request.text, request.locale, catalog());
        handlers.onTyping(false);
        handlers.onMessage(
          makeMessage(request, "bot", reply.text, {
            suggestions: reply.suggestions,
            products: reply.products,
          }),
        );
      }, delayMs);
      timers.add(timer);
    },
    close() {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    },
  };
}

/**
 * 서버에서 온 값을 검사한다. 모양이 틀리면 null(버린다).
 */
function parseMessage(raw: unknown): ChatMessage | null {
  const parsed = chatMessageSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * Socket.IO 서버(apps/realtime)에 연결하는 전송 방식
 */
export function createSocketTransport(url: string, handlers: TransportHandlers): ConsultTransport {
  // `import("…").Socket`은 타입만 가져오는 표기다. 실제 코드는 아래 connect에서 받는다.
  let socket: import("socket.io-client").Socket | null = null;
  return {
    kind: "socket",
    async connect() {
      // 연결하기로 한 순간에만 라이브러리를 받는다(동적 import).
      const { io } = await import("socket.io-client");
      // 웹소켓만 쓰고, 실패하면 다시 시도하지 않는다(바로 브라우저 안 봇으로 넘어가려고).
      const client = io(url, {
        transports: ["websocket"],
        timeout: CONNECT_TIMEOUT_MS,
        reconnection: false,
      });
      socket = client;
      // "연결됨" 이벤트, "연결 오류" 이벤트, 시간 초과 가운데 먼저 오는 것으로 Promise를 끝낸다.
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("timeout")), CONNECT_TIMEOUT_MS);
        client.once("connect", () => {
          clearTimeout(timer);
          resolve();
        });
        client.once("connect_error", (error) => {
          clearTimeout(timer);
          reject(error);
        });
      });
      // 연결된 뒤에야 메시지를 듣기 시작한다. 받은 값(raw)은 unknown으로 받아 검사한다.
      client.on(socketEvents.message, (raw: unknown) => {
        const message = parseMessage(raw);
        if (message) handlers.onMessage(message);
      });
      client.on(socketEvents.typing, (raw: unknown) => {
        handlers.onTyping(
          // `as` 단언 없이 "객체이고 typing 칸이 true인가"를 직접 확인한다(타입 좁히기).
          typeof raw === "object" && raw !== null && "typing" in raw && raw.typing === true,
        );
      });
    },
    send(request) {
      socket?.emit(socketEvents.send, request);
    },
    close() {
      socket?.disconnect();
      socket = null;
    },
  };
}

/**
 * MQTT over WebSocket 브로커(apps/realtime의 Aedes)에 연결하는 전송 방식
 */
export function createMqttTransport(
  url: string,
  sessionId: string,
  handlers: TransportHandlers,
): ConsultTransport {
  let client: import("mqtt").MqttClient | null = null;
  return {
    kind: "mqtt",
    async connect() {
      const mqtt = await import("mqtt");
      // reconnectPeriod: 0 — 끊기면 다시 붙지 않는다.
      const connection = mqtt.connect(url, {
        connectTimeout: CONNECT_TIMEOUT_MS,
        reconnectPeriod: 0,
      });
      client = connection;
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("timeout")), CONNECT_TIMEOUT_MS);
        connection.once("connect", () => {
          clearTimeout(timer);
          resolve();
        });
        connection.once("error", (error) => {
          clearTimeout(timer);
          reject(error);
        });
        // 연결 전에 닫히는 경우도 실패로 본다.
        connection.once("close", () => {
          clearTimeout(timer);
          reject(new Error("closed"));
        });
      });
      // 내 세션의 `…/out` 토픽만 구독한다(서버가 그 밖의 구독은 거절한다).
      await connection.subscribeAsync(mqttTopics.outbound(sessionId));
      connection.on("message", (_topic, payload) => {
        // MQTT의 본문은 바이트라 글자로 바꾼 뒤 JSON으로 읽고 검사한다.
        try {
          const message = parseMessage(JSON.parse(payload.toString()));
          if (message) {
            handlers.onTyping(false);
            handlers.onMessage(message);
          }
        } catch {
          // 형식이 틀린 메시지는 버린다.
        }
      });
    },
    send(request) {
      // MQTT는 브로커가 내가 보낸 메시지를 되돌려 주지 않으므로 화면에 바로 띄운다(Socket.IO는 서버가 되돌려 준다).
      handlers.onMessage(makeMessage(request, "user", request.text));
      handlers.onTyping(true);
      client?.publish(
        mqttTopics.inbound(request.sessionId),
        JSON.stringify({ text: request.text, locale: request.locale }),
      );
    },
    close() {
      // end(true): 보내던 것을 기다리지 않고 바로 끊는다.
      client?.end(true);
      client = null;
    },
  };
}
