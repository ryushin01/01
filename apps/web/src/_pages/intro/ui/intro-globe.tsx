"use client";

import { Box, Button, Flex, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LuArrowLeft, LuArrowRight } from "react-icons/lu";
import { LocaleSwitch } from "@/features/preferences";
import { supportsWebGL, useReducedMotion } from "@/shared/lib";
import { Logo } from "@/shared/ui";
import { createGlobeScene, easeInOutCubic, facingRotation, nextAngle, SEOUL } from "./globe-scene";

type Phase = "spinning" | "landing" | "landed";

const SPIN_SECONDS = 2.4;
const LAND_SECONDS = 2.2;

async function loadMask(): Promise<ImageData> {
  const image = new Image();
  image.src = "/textures/earth-landmask.png";
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no 2d context");
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, image.width, image.height);
}

/**
 * 인트로: 점으로 그린 지구가 돌다가 대한민국에서 멈추고 하이라이트된 뒤,
 * 레이어가 열리며 왼쪽 "쇼핑몰"·오른쪽 "이벤트" 버튼이 나타난다(Language Explorer의 지구 연출).
 */
export function IntroGlobe({
  stats,
}: {
  stats: { products: number; categories: number; deals: number };
}) {
  const t = useTranslations("intro");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("spinning");
  const [webgl, setWebgl] = useState(true);
  const skipRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!supportsWebGL()) {
      setWebgl(false);
      setPhase("landed");
      return;
    }
    let frame = 0;
    let disposed = false;
    let cleanup: (() => void) | null = null;
    const target = facingRotation(SEOUL.lat, SEOUL.lon);

    void loadMask()
      .then((mask) => {
        if (disposed) return;
        const scene = createGlobeScene(canvas, mask);
        const onResize = () => scene.resize(canvas.clientWidth, canvas.clientHeight);
        onResize();
        window.addEventListener("resize", onResize);
        const start = performance.now();
        let landingFrom = { spin: 0, tilt: 0.25, at: 0, to: target.y };
        let currentPhase: Phase = reducedMotion ? "landed" : "spinning";
        let landedAt = reducedMotion ? start - 2000 : 0;
        if (reducedMotion) setPhase("landed");

        const loop = (now: number) => {
          const elapsed = (now - start) / 1000;
          let spin = target.y;
          let tilt = target.x;
          let highlight = 1;
          if (currentPhase === "spinning") {
            spin = elapsed * 0.9;
            tilt = 0.25;
            highlight = 0;
            if (elapsed >= SPIN_SECONDS || skipRef.current) {
              currentPhase = "landing";
              landingFrom = { spin, tilt, at: now, to: nextAngle(spin, target.y) };
              setPhase("landing");
            }
          } else if (currentPhase === "landing") {
            const progress = skipRef.current
              ? 1
              : Math.min(1, (now - landingFrom.at) / 1000 / LAND_SECONDS);
            const eased = easeInOutCubic(progress);
            spin = landingFrom.spin + (landingFrom.to - landingFrom.spin) * eased;
            tilt = landingFrom.tilt + (target.x - landingFrom.tilt) * eased;
            highlight = Math.max(0, (progress - 0.75) * 4);
            if (progress >= 1) {
              currentPhase = "landed";
              landedAt = now;
              setPhase("landed");
            }
          } else {
            // 착륙 뒤에는 아주 천천히 숨 쉬듯 흔들린다(동작 줄이기면 멈춤).
            const since = (now - landedAt) / 1000;
            spin = landingFrom.to + (reducedMotion ? 0 : Math.sin(since * 0.3) * 0.03);
          }
          scene.render({ spin, tilt, highlight, pulse: reducedMotion ? 0.4 : elapsed });
          if (!reducedMotion || currentPhase !== "landed") frame = requestAnimationFrame(loop);
        };
        frame = requestAnimationFrame(loop);
        cleanup = () => {
          window.removeEventListener("resize", onResize);
          scene.dispose();
        };
      })
      .catch(() => {
        setWebgl(false);
        setPhase("landed");
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      cleanup?.();
    };
  }, [reducedMotion]);

  const landed = phase === "landed";
  const layer = {
    opacity: landed ? 1 : 0,
    visibility: landed ? "visible" : "hidden",
    transform: landed ? "translateY(0)" : "translateY(12px)",
    transition: "opacity 0.9s ease, transform 0.9s ease, visibility 0.9s",
  } as const;

  return (
    <Box position="relative" minH="100dvh" bg="#030304" color="#f2ece2" overflow="hidden">
      {webgl ? (
        <Box asChild position="absolute" inset="0" w="full" h="full">
          <canvas ref={canvasRef} role="img" aria-label={t("globeLabel")} />
        </Box>
      ) : (
        <Box
          aria-hidden="true"
          position="absolute"
          left="50%"
          top="50%"
          w="min(70vw, 70vh)"
          aspectRatio="1"
          transform="translate(-50%, -50%)"
          rounded="full"
          bgImage="radial-gradient(circle at 35% 30%, rgba(255,255,255,0.35), rgba(40,40,48,0.6) 45%, #050507 70%)"
          boxShadow="0 0 120px rgba(255,236,220,0.15)"
        />
      )}

      {/* 위 띠: 로고 · 상태 · 건너뛰기 */}
      <Flex
        position="absolute"
        top="0"
        left="0"
        right="0"
        px={{ base: "5", md: "10" }}
        py="6"
        justify="space-between"
        align="center"
        zIndex="1"
      >
        <Logo />
        <HStack gap="3">
          {!landed ? (
            <Button
              variant="outline"
              size="sm"
              rounded="full"
              color="#f2ece2"
              borderColor="whiteAlpha.500"
              _hover={{ bg: "whiteAlpha.200" }}
              onClick={() => {
                skipRef.current = true;
                setPhase("landed");
              }}
            >
              {t("skip")}
            </Button>
          ) : null}
          <Box color="#f2ece2">
            <LocaleSwitch />
          </Box>
        </HStack>
      </Flex>

      {/* 가운데 제목(언제나 읽을 수 있게 처음부터 있음) */}
      <Stack
        position="absolute"
        top={{ base: "16%", md: "14%" }}
        left="0"
        right="0"
        align="center"
        textAlign="center"
        px="6"
        gap="3"
        zIndex="1"
        pointerEvents="none"
      >
        <Text
          role="status"
          fontFamily="mono"
          fontSize="xs"
          letterSpacing="0.3em"
          textTransform="uppercase"
          color="#c8bfb1"
        >
          {landed ? t("landed") : t("locating")}
        </Text>
        <Heading
          as="h1"
          fontSize={{ base: "3xl", md: "6xl" }}
          fontWeight="500"
          letterSpacing="-0.02em"
          lineHeight="1.05"
          textShadow="0 2px 24px rgba(0,0,0,0.8)"
        >
          {t("title")}
        </Heading>
        <Text
          fontSize={{ base: "md", md: "lg" }}
          color="#d9d1c4"
          textShadow="0 1px 12px rgba(0,0,0,0.9)"
        >
          {t("subtitle")}
        </Text>
      </Stack>

      {/* 착륙 뒤 나타나는 레이어: 왼쪽 쇼핑몰, 오른쪽 이벤트 */}
      <Flex
        position="absolute"
        inset="0"
        align={{ base: "stretch", md: "center" }}
        justify={{ base: "flex-end", md: "space-between" }}
        direction={{ base: "column", md: "row" }}
        px={{ base: "5", md: "12" }}
        pb={{ base: "16", md: "0" }}
        gap="4"
        pointerEvents="none"
        zIndex="2"
        style={layer}
      >
        <IntroChoice href="/shop" label={t("shop")} hint={t("shopHint")} side="left" />
        <IntroChoice href="/event" label={t("event")} hint={t("eventHint")} side="right" />
      </Flex>

      {/* 아래: 좌표와 오늘의 수치(레퍼런스의 World Overview 자리) */}
      <Flex
        position="absolute"
        bottom="0"
        left="0"
        right="0"
        px={{ base: "5", md: "10" }}
        py="6"
        justify="space-between"
        align="end"
        zIndex="1"
        style={layer}
        fontFamily="mono"
        fontSize="xs"
        color="#c8bfb1"
      >
        <Text>{t("coordinates")}</Text>
        <Box
          as="dl"
          textAlign="right"
          display={{ base: "none", md: "grid" }}
          gridTemplateColumns="auto auto"
          columnGap="4"
          rowGap="1"
        >
          <Box as="dt" gridColumn="1 / -1" color="#f2ece2">
            {t("stats.title")}
          </Box>
          <dt>{t("stats.products")}</dt>
          <dd>{stats.products}</dd>
          <dt>{t("stats.categories")}</dt>
          <dd>{stats.categories}</dd>
          <dt>{t("stats.deals")}</dt>
          <dd>{stats.deals}</dd>
        </Box>
      </Flex>
    </Box>
  );
}

function IntroChoice({
  href,
  label,
  hint,
  side,
}: {
  href: string;
  label: string;
  hint: string;
  side: "left" | "right";
}) {
  return (
    <Link
      asChild
      pointerEvents="auto"
      display="flex"
      alignItems="center"
      gap="4"
      flexDirection={side === "left" ? "row" : "row-reverse"}
      w={{ base: "full", md: "auto" }}
      minW={{ md: "60" }}
      px="6"
      py="4"
      rounded="full"
      borderWidth="1px"
      borderColor="whiteAlpha.600"
      bg="blackAlpha.600"
      backdropFilter="blur(8px)"
      color="#f2ece2"
      textAlign={side}
      _hover={{ bg: "#e0692a", borderColor: "#e0692a", color: "#0b0b10", textDecoration: "none" }}
      _focusVisible={{ outline: "2px solid #ff9a5c", outlineOffset: "3px" }}
      transition="background 0.25s, color 0.25s"
    >
      <NextLink href={href}>
        <Box
          as="span"
          display="grid"
          placeItems="center"
          w="11"
          h="11"
          rounded="full"
          bg="#f2ece2"
          color="#0b0b10"
          flexShrink={0}
          aria-hidden="true"
        >
          {side === "left" ? <LuArrowLeft /> : <LuArrowRight />}
        </Box>
        <Box as="span" display="grid" flex="1">
          <Text as="span" fontSize="xl" fontWeight="800" letterSpacing="0.2em">
            {label}
          </Text>
          <Text as="span" fontSize="sm" opacity="0.85">
            {hint}
          </Text>
        </Box>
      </NextLink>
    </Link>
  );
}
