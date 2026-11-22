"use client";

import { suggestionsFor } from "@01/consult";
import { Box, Button, chakra, Field, Fieldset, HStack, Input, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { formatKrw } from "@/entities/product";
import type { TransportKind } from "../model/transport";
import { useConsult } from "../model/use-consult";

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
  );
  const [draft, setDraft] = useState("");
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
              <Text whiteSpace="pre-wrap">{message.text}</Text>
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
