import { PRODUCTS } from "@01/catalog";
import {
  type ChatMessage,
  type ClientMessage,
  chatMessageSchema,
  mqttTopics,
  replyTo,
  socketEvents,
} from "@01/consult";

export type TransportKind = "socket" | "mqtt" | "local";

export interface ConsultTransport {
  readonly kind: TransportKind;
  /** 연결. 시간 안에 안 되면 거부한다. */
  connect(): Promise<void>;
  send(message: ClientMessage): void;
  close(): void;
}

export interface TransportHandlers {
  onMessage: (message: ChatMessage) => void;
  onTyping: (typing: boolean) => void;
}

export const CONNECT_TIMEOUT_MS = 3000;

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

/** 브라우저 안 상담 봇: 서버 없이(오프라인에서도) 같은 응답 규칙(@01/consult)으로 답한다. */
export function createLocalTransport(handlers: TransportHandlers, delayMs = 500): ConsultTransport {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  return {
    kind: "local",
    connect: async () => {},
    send(request) {
      handlers.onMessage(makeMessage(request, "user", request.text));
      handlers.onTyping(true);
      const timer = setTimeout(() => {
        timers.delete(timer);
        const reply = replyTo(request.text, request.locale, PRODUCTS);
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

function parseMessage(raw: unknown): ChatMessage | null {
  const parsed = chatMessageSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** Socket.IO 서버(apps/realtime) */
export function createSocketTransport(url: string, handlers: TransportHandlers): ConsultTransport {
  let socket: import("socket.io-client").Socket | null = null;
  return {
    kind: "socket",
    async connect() {
      const { io } = await import("socket.io-client");
      const client = io(url, {
        transports: ["websocket"],
        timeout: CONNECT_TIMEOUT_MS,
        reconnection: false,
      });
      socket = client;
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
      client.on(socketEvents.message, (raw: unknown) => {
        const message = parseMessage(raw);
        if (message) handlers.onMessage(message);
      });
      client.on(socketEvents.typing, (raw: unknown) => {
        handlers.onTyping(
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

/** MQTT over WebSocket 브로커(apps/realtime의 Aedes) */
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
        connection.once("close", () => {
          clearTimeout(timer);
          reject(new Error("closed"));
        });
      });
      await connection.subscribeAsync(mqttTopics.outbound(sessionId));
      connection.on("message", (_topic, payload) => {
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
      // MQTT는 브로커가 내 메시지를 되돌려 주지 않으므로 화면에 바로 띄운다.
      handlers.onMessage(makeMessage(request, "user", request.text));
      handlers.onTyping(true);
      client?.publish(
        mqttTopics.inbound(request.sessionId),
        JSON.stringify({ text: request.text, locale: request.locale }),
      );
    },
    close() {
      client?.end(true);
      client = null;
    },
  };
}
