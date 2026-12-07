/**
 * 실시간 상담 서버. 서로 다른 두 방식의 실시간 통신을 한 프로세스에서 함께 띄운다.
 * - Socket.IO: 브라우저와 서버가 이벤트 이름으로 메시지를 주고받는다(웹 채팅에 흔히 쓴다).
 * - MQTT: "토픽"에 발행(publish)하고 구독(subscribe)하는 방식. 브로커(Aedes)가 가운데서 전달한다(IoT 기기에 흔히 쓴다).
 *   브라우저는 TCP를 직접 열 수 없어 WebSocket 위에 MQTT를 태운다(mqttWsPort).
 * 두 방식 모두 같은 봇 규칙(consult-service.ts)으로 답한다.
 */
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
  // Socket.IO(HTTP) 포트. 0을 주면 운영체제가 빈 포트를 골라 준다(테스트용).
  socketPort: number;
  // MQTT over WebSocket 포트(브라우저용)
  mqttWsPort: number;
  // MQTT TCP 포트(기기·명령줄 도구용)
  mqttTcpPort: number;
  // Socket.IO에 접속을 허락할 웹 주소(CORS)
  corsOrigins: string[];
  // 봇이 답하기 전에 "입력 중"을 보여 줄 시간(ms). 테스트는 0으로 둔다.
  replyDelayMs?: number;
}

/**
 * 띄운 서버: 실제로 열린 포트와 닫는 함수
 */
export interface RealtimeServer {
  ports: { socket: number; mqttWs: number; mqttTcp: number };
  close: () => Promise<void>;
}

// 브로커가 봇으로서 발행할 때 쓰는 이름(자기가 보낸 것에 다시 답하지 않게 구분한다)
const BOT_CLIENT_ID = "01-consult-bot";

/**
 * `server.address()`는 포트 정보 객체·문자열·null 가운데 하나를 준다. 객체일 때만 포트를 꺼낸다.
 */
function portOf(address: AddressInfo | string | null): number {
  return typeof address === "object" && address ? address.port : 0;
}

/**
 * 서버 셋(Socket.IO, MQTT ws, MQTT tcp)을 띄우고 열린 포트와 닫는 함수를 돌려준다.
 */
export async function startRealtimeServer(options: RealtimeOptions): Promise<RealtimeServer> {
  const delay = options.replyDelayMs ?? 600;

  // ── MQTT 브로커(Aedes) ─────────────────────────────
  // 발행·구독 요청마다 권한을 묻는 함수를 넘긴다. callback(null)이면 허락, callback(오류)면 거부.
  const broker = await Aedes.createBroker({
    authorizePublish: (client, packet, callback) => {
      // 브로커 자신이 보내는 응답(client 없음)은 그대로 둔다.
      if (!client || canClientPublish(packet.topic)) return callback(null);
      return callback(new Error("이 토픽에는 보낼 수 없습니다."));
    },
    authorizeSubscribe: (_client, subscription, callback) => {
      if (canClientSubscribe(subscription.topic)) return callback(null, subscription);
      // null을 넘기면 연결을 끊지 않고 "구독 거부"(SUBACK 128)로 답한다.
      return callback(null, null);
    },
  });

  // 누군가 발행할 때마다 불린다. 손님이 `…/in`에 보낸 것만 골라 봇의 답을 `…/out`에 발행한다.
  broker.on("publish", (packet, client) => {
    // 브로커 자신이나 봇이 보낸 것은 건너뛴다(끝없이 서로 답하는 일을 막는다).
    if (!client || client.id === BOT_CLIENT_ID) return;
    const sessionId = sessionIdFromInboundTopic(packet.topic);
    if (!sessionId) return;
    const raw = parseJson(packet.payload);
    // 세션 ID는 본문이 아니라 토픽에서 꺼낸 값으로 덮어쓴다(본문에 남의 세션을 적어 보내도 소용없게).
    const result = handleConsultMessage(
      typeof raw === "object" && raw !== null ? { ...raw, sessionId } : raw,
    );
    if (!result.ok) return;
    // 잠깐 기다렸다가 답한다(사람이 입력하는 듯한 간격).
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

  // 같은 브로커를 두 통로에 연결한다: TCP는 그대로, WebSocket은 스트림으로 바꿔서.
  const mqttTcp = createNetServer(broker.handle);
  const mqttWsHttp = createHttpServer();
  const wss = new WebSocketServer({ server: mqttWsHttp });
  wss.on("connection", (socket, request) => {
    broker.handle(createWebSocketStream(socket), request);
  });

  // ── Socket.IO ──────────────────────────────────────
  // 상태 확인용 주소(/health)만 답하고 나머지는 404. Socket.IO는 이 HTTP 서버에 붙어 `/socket.io/` 경로를 가져간다.
  const socketHttp = createHttpServer((request, response) => {
    if (request.url === "/health") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ ok: true }));
      return;
    }
    response.writeHead(404);
    response.end();
  });
  // serveClient: false — 서버가 클라이언트용 JS 파일을 내주지 않는다(웹은 번들에 든 socket.io-client를 쓴다).
  const io = new SocketServer(socketHttp, {
    cors: { origin: options.corsOrigins },
    serveClient: false,
  });
  io.on("connection", (socket) => {
    // 손님이 보낸 메시지. 받은 값은 믿지 않고 handleConsultMessage가 검사한다.
    socket.on(socketEvents.send, (raw: unknown) => {
      const result = handleConsultMessage(raw);
      if (!result.ok) {
        socket.emit("consult:error", { error: result.error });
        return;
      }
      // 같은 세션끼리 "방"으로 묶어 그 방에만 보낸다(같은 손님의 여러 탭이 함께 받는다).
      // 순서: 손님 말 되돌려 주기 → "입력 중" 켜기 → 잠깐 뒤 "입력 중" 끄고 봇의 답.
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

  /**
   * listen을 Promise로 감싸 "실제로 열린 포트"를 돌려받는다(포트 0을 넘긴 경우 여기서 알 수 있다).
   */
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

  // 닫을 때는 연 순서의 반대로, 하나씩 끝나기를 기다린다.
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
