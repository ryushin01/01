"use client";

/**
 * 상담 대화창: 전송 방식 고르기 · 연결 상태 · 대화 로그 · 자주 묻는 질문 · 입력칸.
 */
import { streamReply, suggestionsFor } from "@01/consult";
import { Box, Button, chakra, Field, Fieldset, HStack, Input, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { formatKrw } from "@/entities/product";
import { useReducedMotion } from "@/shared/lib";
import type { TransportKind } from "../model/transport";
import { useConsult } from "../model/use-consult";

// 단어 사이 기다림(ms). 긴 답도 2초 안팎에 끝난다.
const WORD_DELAY_MS = 35;

/**
 * 브라우저 안 상담 봇의 답을 단어 단위로 흘려 보여 준다(타자 치듯). `animate`가 꺼지면 바로 전체를 보인다.
 * 스크린 리더에는 조각마다 읽히지 않도록, 흘리는 동안 부모 로그의 aria-busy를 켜 두었다가 끝나면 푼다(onBusy).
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
  // 지금까지 보인 글
  const [shown, setShown] = useState(animate ? "" : text);
  useEffect(() => {
    if (!animate) {
      setShown(text);
      return;
    }
    // AbortController: 화면을 떠나거나 글이 바뀌면 흘려보내기를 멈추라는 신호를 보낸다.
    const controller = new AbortController();
    onBusy(true);
    // 이펙트 함수 자체는 async일 수 없어, 안에서 async 함수를 만들어 바로 부른다.
    (async () => {
      let acc = "";
      // `for await`: 비동기 제너레이터가 조각을 하나씩 내놓을 때마다 받아 이어 붙인다.
      for await (const chunk of streamReply(text, {
        delayMs: WORD_DELAY_MS,
        signal: controller.signal,
      })) {
        acc += chunk;
        setShown(acc);
      }
      // 중단되지 않고 끝났으면 원문 전체로 맞춘다.
      if (!controller.signal.aborted) setShown(text);
      onBusy(false);
    })();
    // 정리: 중단 신호를 보내고 "바쁨"을 푼다.
    return () => {
      controller.abort();
      onBusy(false);
    };
  }, [text, animate, onBusy]);
  return <Text whiteSpace="pre-wrap">{shown}</Text>;
}

/**
 * socketUrl·mqttUrl: 실시간 서버 주소(없으면 null)
 */
export function ConsultPanel({
  socketUrl,
  mqttUrl,
}: {
  socketUrl: string | null;
  mqttUrl: string | null;
}) {
  const t = useTranslations("consult");
  const locale = useLocale();
  // 고를 수 있는 전송 방식. 주소가 있는 것만 넣고, 브라우저 안 봇(local)은 늘 있다.
  // `...(조건 ? [값] : [])`은 조건에 맞을 때만 배열에 넣는 관용구다.
  const available: TransportKind[] = [
    ...(socketUrl ? (["socket"] as const) : []),
    ...(mqttUrl ? (["mqtt"] as const) : []),
    "local",
  ];
  // 처음에는 목록의 첫 번째(서버가 있으면 Socket.IO, 없으면 브라우저 안 봇)
  const [requested, setRequested] = useState<TransportKind>(available[0] ?? "local");
  const { messages, typing, state, send } = useConsult(
    requested,
    { socket: socketUrl, mqtt: mqttUrl },
    locale,
    t("demoQuestion"),
  );
  // 입력 중인 글, 봇의 답을 흘리는 중인지
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const reducedMotion = useReducedMotion();
  const logRef = useRef<HTMLDivElement>(null);

  // 새 메시지가 오거나 "입력 중"이 바뀌면 대화창을 맨 아래로 내린다.
  // 조건식의 `messages.length + Number(typing) >= 0`은 늘 참이다. 두 값을 이펙트 안에서 읽어 "이 값이 바뀌면 다시 돈다"는 뜻을 린트에 알린다.
  useEffect(() => {
    const log = logRef.current;
    if (log && messages.length + Number(typing) >= 0) log.scrollTop = log.scrollHeight;
  }, [messages.length, typing]);

  // 연결 상태를 문구로 바꾼다(연결 중 / 서버에 닿지 않아 봇으로 바꿈 / 봇 / 연결됨).
  const transportName = (kind: TransportKind) => t(`transports.${kind}`);
  const statusText =
    state.phase === "connecting"
      ? t("status.connecting", { transport: transportName(state.requested) })
      : state.phase === "fallback"
        ? t("status.fallback", { transport: transportName(state.requested) })
        : state.kind === "local"
          ? t("status.local")
          : t("status.connected", { transport: transportName(state.kind) });

  // 실시간 서버로 연결된 때는 받은 그대로 보이고, 브라우저 안 봇의 "마지막 답"만 흘려 보여 준다(동작 줄이기에서는 흘리지 않는다).
  const isLocal =
    state.phase === "fallback" || (state.phase === "connected" && state.kind === "local");
  // at(-1): 배열의 마지막 원소
  const streamingId = isLocal && !reducedMotion ? messages.at(-1)?.id : undefined;

  // 마지막 답이 이어서 물을 질문을 줬으면 그것을, 아니면 기본 질문 목록을 보여 준다.
  const suggestions = messages.at(-1)?.suggestions.length
    ? (messages.at(-1)?.suggestions ?? [])
    : suggestionsFor(locale);

  return (
    <Stack gap="5">
      {/* 전송 방식이 둘 이상일 때만 고르는 칸을 보여 준다(공개 데모는 봇 하나라 숨는다). */}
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

      {/* 연결 상태. role="status"라 바뀔 때마다 스크린 리더가 읽는다("연결할 수 없습니다" 포함). */}
      <Text
        role="status"
        fontSize="sm"
        color={state.phase === "fallback" ? "accent.fg" : "fg.muted"}
        data-testid="consult-status"
      >
        {statusText}
      </Text>

      {/* 대화 로그. role="log" + aria-live: 새 메시지를 읽어 준다. aria-busy: 답을 흘리는 동안에는 읽기를 미룬다. */}
      {/* tabIndex={0}: 키보드로 초점을 주고 방향키로 스크롤할 수 있게 한다. */}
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
          {/* 첫 인사(늘 보이는 안내) */}
          <Box alignSelf="flex-start" maxW="85%" bg="bg.muted" rounded="lg" px="4" py="3">
            <Text fontSize="xs" color="fg.muted">
              {t("bot")}
            </Text>
            <Text>{t("intro")}</Text>
          </Box>
          {/* 손님 말은 오른쪽·강조색, 봇의 답은 왼쪽·회색 */}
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
              {/* 봇이 추천한 상품: 상세로 가는 링크와 할인가 */}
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
          {/* 봇이 "입력 중"일 때 */}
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
        {/* 자주 묻는 질문: 누르면 그 문장을 그대로 보낸다. 제목과 목록을 aria-labelledby로 잇는다. */}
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

      {/* 입력칸. 폼으로 감싸 Enter로도 보낼 수 있다. */}
      <chakra.form
        display="flex"
        gap="3"
        alignItems="end"
        // preventDefault: 폼의 기본 동작(페이지를 새로 여는 제출)을 막고 직접 보낸다.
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
