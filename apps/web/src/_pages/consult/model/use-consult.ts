"use client";

/**
 * 상담 연결을 맡는 훅. 화면(ConsultPanel)은 여기서 메시지 목록·상태·보내기 함수만 받는다.
 */
import type { ChatMessage, ConsultLocale } from "@01/consult";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useCatalog } from "@/entities/product";
import {
  type ConsultTransport,
  createLocalTransport,
  createMqttTransport,
  createSocketTransport,
  demoConversation,
  type TransportHandlers,
  type TransportKind,
} from "./transport";

/**
 * 연결 상태. phase로 갈리는 구별된 유니온이다.
 * connecting(연결 중) → connected(연결됨) 또는 fallback(실패해서 브라우저 안 봇으로 바꿈)
 */
export type ConnectionState =
  | { phase: "connecting"; requested: TransportKind }
  | { phase: "connected"; kind: TransportKind }
  | { phase: "fallback"; requested: TransportKind };

/**
 * 상담 세션 ID. 같은 탭에서는 새로 고쳐도 같은 값을 쓴다(sessionStorage).
 * 저장소를 못 쓰는 환경이면 매번 새 값을 만든다. 저장값은 형식을 확인한 뒤에만 믿는다.
 */
function sessionId(): string {
  const key = "01-consult-session";
  try {
    const saved = window.sessionStorage.getItem(key);
    if (saved && /^[A-Za-z0-9-]{8,64}$/.test(saved)) return saved;
    const created = crypto.randomUUID();
    window.sessionStorage.setItem(key, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * 상담 연결 훅. 고른 방식(Socket.IO·MQTT)이 시간 안에 연결되지 않으면 브라우저 안 상담 봇으로 바꾼다.
 * requested: 고른 방식, urls: 서버 주소, locale: 화면 언어, demoQuestion: 데모 대화에 쓸 질문 문구
 */
export function useConsult(
  requested: TransportKind,
  urls: { socket: string | null; mqtt: string | null },
  locale: ConsultLocale,
  demoQuestion: string,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [state, setState] = useState<ConnectionState>({ phase: "connecting", requested });
  // 지금 쓰는 전송 방식과 세션 ID. 화면을 다시 그릴 필요가 없는 값이라 ref에 둔다.
  const transport = useRef<ConsultTransport | null>(null);
  const session = useRef<string>("");
  // 관리자가 고친 이름·정가를 얹은 상품 목록. 이펙트 안의 봇이 늘 최신 목록을 읽게 이펙트 이벤트로 감싼다.
  const catalog = useCatalog();
  const latestCatalog = useEffectEvent(() => catalog);
  // 브라우저 안 봇으로 답할 때 대화가 비어 있으면 데모 대화를 먼저 보여 준다(빈 화면 대신).
  // useEffectEvent로 만든 함수는 이펙트의 의존성 배열에 넣지 않아도 "부르는 순간"의 최신 locale·demoQuestion을 읽는다.
  // 덕분에 언어를 바꿔도 연결 이펙트가 다시 돌지 않는다(다시 돌면 연결을 끊고 새로 맺게 된다).
  const showDemo = useEffectEvent(() => {
    setMessages((list) =>
      list.length ? list : demoConversation(session.current, locale, demoQuestion, catalog),
    );
  });

  // 연결 이펙트: 방식이나 주소가 바뀔 때만 다시 돈다.
  useEffect(() => {
    if (!session.current) session.current = sessionId();
    // cancelled: 이 이펙트가 정리된(화면을 떠났거나 방식을 바꾼) 뒤에 늦게 도착한 응답을 무시하기 위한 표시
    let cancelled = false;
    const handlers: TransportHandlers = {
      onMessage: (message) => {
        if (!cancelled)
          // 같은 id의 메시지는 한 번만 넣는다(다시 연결했을 때 중복 방지). `[...list, message]`는 새 배열을 만들어 React가 바뀐 것을 알게 한다.
          setMessages((list) =>
            list.some((item) => item.id === message.id) ? list : [...list, message],
          );
      },
      onTyping: (value) => {
        if (!cancelled) setTyping(value);
      },
    };
    // 고른 방식과 주소에 맞는 전송 방식을 만든다. 주소가 없으면 브라우저 안 봇.
    const target: ConsultTransport =
      requested === "socket" && urls.socket
        ? createSocketTransport(urls.socket, handlers)
        : requested === "mqtt" && urls.mqtt
          ? createMqttTransport(urls.mqtt, session.current, handlers)
          : createLocalTransport(handlers, undefined, latestCatalog);
    setState({ phase: "connecting", requested });
    target
      .connect()
      .then(() => {
        // 연결되는 사이에 떠났으면 바로 닫는다.
        if (cancelled) return target.close();
        transport.current = target;
        setState({ phase: "connected", kind: target.kind });
        if (target.kind === "local") showDemo();
      })
      // 연결 실패(시간 초과 포함): 브라우저 안 봇으로 바꾸고 상태를 fallback으로 알린다.
      .catch(() => {
        target.close();
        if (cancelled) return;
        transport.current = createLocalTransport(handlers, undefined, latestCatalog);
        setState({ phase: "fallback", requested });
        showDemo();
      });
    // 정리 함수: 다음 이펙트가 돌기 전과 화면을 떠날 때 불린다.
    return () => {
      cancelled = true;
      transport.current?.close();
      transport.current = null;
    };
  }, [requested, urls.socket, urls.mqtt]);

  /**
   * 메시지를 보낸다. 앞뒤 공백을 떼고 500자까지만(서버의 검사 규칙과 같게).
   */
  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !transport.current) return;
    transport.current.send({ sessionId: session.current, text: trimmed.slice(0, 500), locale });
  };

  return { messages, typing, state, send };
}
