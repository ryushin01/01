import { createServer as createHttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createServer as createNetServer } from "node:net";
import { mqttTopics, sessionIdFromInboundTopic, socketEvents } from "@01/consult";
import { Aedes } from "aedes";
import { Server as SocketServer } from "socket.io";
import { createWebSocketStream, WebSocketServer } from "ws";
import { handleConsultMessage, parseJson } from "./consult-service";
import { canClientPublish, canClientSubscribe } from "./policy";

export interface RealtimeOptions {
  /** Socket.IO(HTTP) 포트. 0이면 빈 포트 */
  socketPort: number;
  /** MQTT over WebSocket 포트(브라우저용) */
  mqttWsPort: number;
  /** MQTT TCP 포트(기기·도구용) */
  mqttTcpPort: number;
  /** Socket.IO CORS 허용 주소 */
  corsOrigins: string[];
  /** 챗봇 응답 전에 "입력 중"을 보여 줄 시간(ms) */
  replyDelayMs?: number;
}

export interface RealtimeServer {
  ports: { socket: number; mqttWs: number; mqttTcp: number };
  close: () => Promise<void>;
}

const BOT_CLIENT_ID = "01-consult-bot";

function portOf(address: AddressInfo | string | null): number {
  return typeof address === "object" && address ? address.port : 0;
}

export async function startRealtimeServer(options: RealtimeOptions): Promise<RealtimeServer> {
  const delay = options.replyDelayMs ?? 600;

  // ── MQTT 브로커(Aedes) ─────────────────────────────
  const broker = await Aedes.createBroker({
    authorizePublish: (client, packet, callback) => {
      // 브로커 자신이 보내는 응답(client 없음)은 그대로 둔다.
      if (!client || canClientPublish(packet.topic)) return callback(null);
      return callback(new Error("이 토픽에는 보낼 수 없습니다."));
    },
    authorizeSubscribe: (_client, subscription, callback) => {
      if (canClientSubscribe(subscription.topic)) return callback(null, subscription);
      // null을 넘기면 연결을 끊지 않고 거부(SUBACK 128)로 답한다.
      return callback(null, null);
    },
  });

  broker.on("publish", (packet, client) => {
    if (!client || client.id === BOT_CLIENT_ID) return;
    const sessionId = sessionIdFromInboundTopic(packet.topic);
    if (!sessionId) return;
    const raw = parseJson(packet.payload);
    const result = handleConsultMessage(
      typeof raw === "object" && raw !== null ? { ...raw, sessionId } : raw,
    );
    if (!result.ok) return;
    setTimeout(() => {
      broker.publish(
        {
          cmd: "publish",
          topic: mqttTopics.outbound(sessionId),
          payload: Buffer.from(JSON.stringify(result.bot)),
          qos: 0,
          retain: false,
          dup: false,
        },
        () => {},
      );
    }, delay);
  });

  const mqttTcp = createNetServer(broker.handle);
  const mqttWsHttp = createHttpServer();
  const wss = new WebSocketServer({ server: mqttWsHttp });
  wss.on("connection", (socket, request) => {
    broker.handle(createWebSocketStream(socket), request);
  });

  // ── Socket.IO ──────────────────────────────────────
  const socketHttp = createHttpServer((request, response) => {
    if (request.url === "/health") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ ok: true }));
      return;
    }
    response.writeHead(404);
    response.end();
  });
  const io = new SocketServer(socketHttp, {
    cors: { origin: options.corsOrigins },
    serveClient: false,
  });
  io.on("connection", (socket) => {
    socket.on(socketEvents.send, (raw: unknown) => {
      const result = handleConsultMessage(raw);
      if (!result.ok) {
        socket.emit("consult:error", { error: result.error });
        return;
      }
      const room = `session:${result.request.sessionId}`;
      void socket.join(room);
      io.to(room).emit(socketEvents.message, result.user);
      io.to(room).emit(socketEvents.typing, { typing: true });
      setTimeout(() => {
        io.to(room).emit(socketEvents.typing, { typing: false });
        io.to(room).emit(socketEvents.message, result.bot);
      }, delay);
    });
  });

  const listen = (
    server: ReturnType<typeof createHttpServer> | ReturnType<typeof createNetServer>,
    port: number,
  ) =>
    new Promise<number>((resolve) => {
      server.listen(port, () => resolve(portOf(server.address())));
    });

  const ports = {
    socket: await listen(socketHttp, options.socketPort),
    mqttWs: await listen(mqttWsHttp, options.mqttWsPort),
    mqttTcp: await listen(mqttTcp, options.mqttTcpPort),
  };

  return {
    ports,
    close: async () => {
      await new Promise<void>((resolve) => io.close(() => resolve()));
      wss.close();
      await new Promise<void>((resolve) => mqttWsHttp.close(() => resolve()));
      await new Promise<void>((resolve) => mqttTcp.close(() => resolve()));
      await new Promise<void>((resolve) => broker.close(() => resolve()));
    },
  };
}
