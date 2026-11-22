"use client";

import type { ChatMessage, ConsultLocale } from "@01/consult";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type ConsultTransport,
  createLocalTransport,
  createMqttTransport,
  createSocketTransport,
  type TransportHandlers,
  type TransportKind,
} from "./transport";

export type ConnectionState =
  | { phase: "connecting"; requested: TransportKind }
  | { phase: "connected"; kind: TransportKind }
  | { phase: "fallback"; requested: TransportKind };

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
 * 상담 연결. 고른 방식(Socket.IO·MQTT)이 시간 안에 연결되지 않으면 브라우저 안 상담 봇으로 바꾼다.
 */
export function useConsult(
  requested: TransportKind,
  urls: { socket: string | null; mqtt: string | null },
  locale: ConsultLocale,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [state, setState] = useState<ConnectionState>({ phase: "connecting", requested });
  const transport = useRef<ConsultTransport | null>(null);
  const session = useRef<string>("");

  useEffect(() => {
    if (!session.current) session.current = sessionId();
    let cancelled = false;
    const handlers: TransportHandlers = {
      onMessage: (message) => {
        if (!cancelled)
          setMessages((list) =>
            list.some((item) => item.id === message.id) ? list : [...list, message],
          );
      },
      onTyping: (value) => {
        if (!cancelled) setTyping(value);
      },
    };
    const target: ConsultTransport =
      requested === "socket" && urls.socket
        ? createSocketTransport(urls.socket, handlers)
        : requested === "mqtt" && urls.mqtt
          ? createMqttTransport(urls.mqtt, session.current, handlers)
          : createLocalTransport(handlers);
    setState({ phase: "connecting", requested });
    target
      .connect()
      .then(() => {
        if (cancelled) return target.close();
        transport.current = target;
        setState({ phase: "connected", kind: target.kind });
      })
      .catch(() => {
        target.close();
        if (cancelled) return;
        transport.current = createLocalTransport(handlers);
        setState({ phase: "fallback", requested });
      });
    return () => {
      cancelled = true;
      transport.current?.close();
      transport.current = null;
    };
  }, [requested, urls.socket, urls.mqtt]);

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !transport.current) return;
      transport.current.send({ sessionId: session.current, text: trimmed.slice(0, 500), locale });
    },
    [locale],
  );

  return { messages, typing, state, send };
}
