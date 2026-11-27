"use client";

import { streamReply, suggestionsFor } from "@01/consult";
import { Box, Button, chakra, Field, Fieldset, HStack, Input, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { formatKrw } from "@/entities/product";
import { useReducedMotion } from "@/shared/lib";
import type { TransportKind } from "../model/transport";
import { useConsult } from "../model/use-consult";

/** 단어 사이 기다림(ms). 긴 답도 2초 안팎에 끝난다. */
const WORD_DELAY_MS = 35;

/**
 * 브라우저 안 상담 봇의 답을 단어 단위로 흘려 보여 준다. `animate`가 꺼지면 바로 전체를 보인다.
 * 읽어 주는 건 부모 로그(`aria-busy`가 풀릴 때)가 완성된 문장으로 한 번만 한다.
 */
function BotText({
  text,
  animate,
  onBusy,
}: {
  text: string;
  animate: boolean;
  onBusy: (busy: boolean) => void;
}) {
  const [shown, setShown] = useState(animate ? "" : text);
  useEffect(() => {
    if (!animate) {
      setShown(text);
      return;
    }
    const controller = new AbortController();
    onBusy(true);
    (async () => {
      let acc = "";
      for await (const chunk of streamReply(text, {
        delayMs: WORD_DELAY_MS,
        signal: controller.signal,
      })) {
        acc += chunk;
        setShown(acc);
      }
      if (!controller.signal.aborted) setShown(text);
      onBusy(false);
    })();
    return () => {
      controller.abort();
      onBusy(false);
    };
  }, [text, animate, onBusy]);
  return <Text whiteSpace="pre-wrap">{shown}</Text>;
}

export function ConsultPanel({
  socketUrl,
  mqttUrl,
}: {
  socketUrl: string | null;
  mqttUrl: string | null;
}) {
  const t = useTranslations("consult");
  const locale = useLocale();
  const available: TransportKind[] = [
    ...(socketUrl ? (["socket"] as const) : []),
    ...(mqttUrl ? (["mqtt"] as const) : []),
    "local",
  ];
  const [requested, setRequested] = useState<TransportKind>(available[0] ?? "local");
  const { messages, typing, state, send } = useConsult(
    requested,
    { socket: socketUrl, mqtt: mqttUrl },
    locale,
    t("demoQuestion"),
  );
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const reducedMotion = useReducedMotion();
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = logRef.current;
    if (log && messages.length + Number(typing) >= 0) log.scrollTop = log.scrollHeight;
  }, [messages.length, typing]);

  const transportName = (kind: TransportKind) => t(`transports.${kind}`);
  const statusText =
    state.phase === "connecting"
      ? t("status.connecting", { transport: transportName(state.requested) })
      : state.phase === "fallback"
        ? t("status.fallback", { transport: transportName(state.requested) })
        : state.kind === "local"
          ? t("status.local")
          : t("status.connected", { transport: transportName(state.kind) });

  // 실시간 서버(Socket.IO·MQTT)로 연결된 때는 받은 그대로 보이고, 브라우저 안 봇의 마지막 답만 흘린다.
  const isLocal =
    state.phase === "fallback" || (state.phase === "connected" && state.kind === "local");
  const streamingId = isLocal && !reducedMotion ? messages.at(-1)?.id : undefined;

  const suggestions = messages.at(-1)?.suggestions.length
    ? (messages.at(-1)?.suggestions ?? [])
    : suggestionsFor(locale);

  return (
    <Stack gap="5">
      {available.length > 1 ? (
        <Fieldset.Root>
          <Fieldset.Legend fontWeight="700" mb="2">
            {t("transport")}
          </Fieldset.Legend>
          <HStack gap="3" wrap="wrap">
            {available.map((kind) => (
              <chakra.label
                key={kind}
                display="flex"
                alignItems="center"
                gap="2"
                minH="11"
                px="3"
                borderWidth="1px"
                rounded="md"
                borderColor={requested === kind ? "accent.solid" : "border"}
                cursor="pointer"
              >
                <chakra.input
                  type="radio"
                  name="transport"
                  value={kind}
                  checked={requested === kind}
                  onChange={() => setRequested(kind)}
                  w="4"
                  h="4"
                  accentColor="var(--chakra-colors-accent-solid)"
                />
                {transportName(kind)}
              </chakra.label>
            ))}
          </HStack>
        </Fieldset.Root>
      ) : null}

      <Text
        role="status"
        fontSize="sm"
        color={state.phase === "fallback" ? "accent.fg" : "fg.muted"}
        data-testid="consult-status"
      >
        {statusText}
      </Text>

      <Box
        ref={logRef}
        role="log"
        aria-label={t("log")}
        aria-live="polite"
        aria-busy={streaming}
        tabIndex={0}
        borderWidth="1px"
        borderColor="border"
        rounded="xl"
        bg="bg.panel"
        p="4"
        h={{ base: "60vh", md: "28rem" }}
        overflowY="auto"
      >
        <Stack gap="3">
          <Box alignSelf="flex-start" maxW="85%" bg="bg.muted" rounded="lg" px="4" py="3">
            <Text fontSize="xs" color="fg.muted">
              {t("bot")}
            </Text>
            <Text>{t("intro")}</Text>
          </Box>
          {messages.map((message) => (
            <Box
              key={message.id}
              alignSelf={message.role === "user" ? "flex-end" : "flex-start"}
              maxW="85%"
              bg={message.role === "user" ? "accent.solid" : "bg.muted"}
              color={message.role === "user" ? "accent.contrast" : "fg"}
              rounded="lg"
              px="4"
              py="3"
            >
              <Text fontSize="xs" opacity="0.8">
                {message.role === "user" ? t("you") : t("bot")}
              </Text>
              {message.role === "bot" ? (
                <BotText
                  text={message.text}
                  animate={message.id === streamingId}
                  onBusy={setStreaming}
                />
              ) : (
                <Text whiteSpace="pre-wrap">{message.text}</Text>
              )}
              {message.products.length ? (
                <Stack as="ul" listStyleType="none" gap="2" mt="2">
                  {message.products.map((product) => (
                    <li key={product.slug}>
                      <NextLink
                        href={`/shop/products/${product.slug}`}
                        style={{ textDecoration: "underline" }}
                      >
                        {t("viewProduct", { name: product.name })}
                      </NextLink>{" "}
                      · {formatKrw(product.salePrice, locale)}
                    </li>
                  ))}
                </Stack>
              ) : null}
            </Box>
          ))}
          {typing ? (
            <Text fontSize="sm" color="fg.muted">
              {t("typing")}
            </Text>
          ) : null}
        </Stack>
      </Box>

      <Box>
        <Text fontWeight="700" fontSize="sm" mb="2" id="consult-suggestions">
          {t("suggestions")}
        </Text>
        <HStack
          as="ul"
          listStyleType="none"
          gap="2"
          wrap="wrap"
          aria-labelledby="consult-suggestions"
        >
          {suggestions.map((text) => (
            <li key={text}>
              <Button
                size="sm"
                variant="outline"
                rounded="full"
                color="fg"
                borderColor="border"
                disabled={state.phase === "connecting"}
                onClick={() => send(text)}
              >
                {text}
              </Button>
            </li>
          ))}
        </HStack>
      </Box>

      <chakra.form
        display="flex"
        gap="3"
        alignItems="end"
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
          setDraft("");
        }}
      >
        <Field.Root flex="1">
          <Field.Label>{t("input")}</Field.Label>
          <Input
            value={draft}
            maxLength={500}
            onChange={(event) => setDraft(event.currentTarget.value)}
            autoComplete="off"
          />
        </Field.Root>
        <Button
          type="submit"
          rounded="full"
          bg="accent.solid"
          color="accent.contrast"
          disabled={state.phase === "connecting" || !draft.trim()}
        >
          {t("send")}
        </Button>
      </chakra.form>
    </Stack>
  );
}
