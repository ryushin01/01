"use client";

import { Box, Flex, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import Image from "next/image";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { CATEGORIES, type Category, productImagePath } from "@/entities/product";
import { supportsWebGL, useReducedMotion } from "@/shared/lib";
import { createPlanetMaterial, createStarfield, PLANET_LOOKS } from "@/shared/lib/three";

export interface PlanetSummary {
  category: Category;
  dealCount: number;
  maxDiscount: number;
  coverSlug: string;
}

/** 지도 단계의 행성 위치(x, y)와 크기 */
const LAYOUT: Record<Category, { x: number; y: number; r: number }> = {
  sunglasses: { x: -5.6, y: 1.5, r: 0.7 },
  rings: { x: 0.8, y: 2.1, r: 0.55 },
  ties: { x: 4.2, y: -0.4, r: 0.6 },
  suits: { x: -2.2, y: -2.9, r: 0.8 },
  bracelets: { x: 6.0, y: -3.2, r: 0.6 },
  necklaces: { x: -6.3, y: -3.0, r: 0.5 },
};
const APEX = new THREE.Vector3(0, 5.4, 0);

// Astral Frontier 레퍼런스에서 getComputedStyle로 읽은 값을 그대로 옮김(사용자 지시로 글자 대비는 따지지 않음)
const FONT = "var(--font-oxanium), var(--font-elice), ui-monospace, monospace";
const TEXT = "#8f7e77"; // rgb(143,126,119): 본문·선·조준선
const TEXT_STRONG = "#a8948b"; // rgb(168,148,139): 큰 제목 바탕색
const GREEN = "#4f8735"; // rgb(79,135,53): 수치·초록 행성
const LIGHT = "#82726d"; // rgb(130,114,109): 위·아래 번지는 빛(blur 100px, screen)
const LINE = "rgba(143, 126, 119, 0.2)";
/** 행성마다 레퍼런스의 강조색 네 가지(청록·금빛·붉은·초록)를 돌려 쓴다 */
const ACCENT: Record<Category, string> = {
  sunglasses: "#83c0ae",
  suits: "#b24f42",
  ties: "#e2aa43",
  bracelets: "#4f8735",
  rings: "#83c0ae",
  necklaces: "#e2aa43",
};
const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.6  0 0 0 0 0.55  0 0 0 0 0.5  0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const hudText = {
  fontFamily: FONT,
  fontSize: "xs",
  letterSpacing: "0.22em",
  textTransform: "uppercase",
} as const;

/** 행성마다 다른 조준선 네 가지(삼각형·점선 원·마름모·눈금) */
function Reticle({ variant }: { variant: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 0.5 } as const;
  let shapes: ReactNode;
  switch (variant % 4) {
    case 0:
      shapes = (
        <>
          <circle r="46" strokeDasharray="1.5 2.2" />
          <polygon points="-44,-30 44,-30 0,46" />
          <polygon points="-7,50 7,50 0,58" />
          <rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" />
          <rect x="-3" y="-3" width="6" height="6" />
        </>
      );
      break;
    case 1:
      shapes = (
        <>
          <circle r="44" strokeDasharray="3 2.4" />
          <circle r="36" />
          <circle cx="-36" cy="0" r="1.6" />
          <circle cx="31" cy="-18" r="1.6" />
          <circle cx="31" cy="18" r="1.6" />
          <polygon points="0,-44 -38,22 38,22" />
          <rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" />
        </>
      );
      break;
    case 2:
      shapes = (
        <>
          <circle r="30" />
          <circle r="44" strokeDasharray="1.2 2.4" />
          <circle cx="0" cy="-50" r="2" />
          <circle cx="0" cy="50" r="2" />
          <circle cx="-50" cy="0" r="2" />
          <circle cx="50" cy="0" r="2" />
          <polygon points="0,-38 38,0 0,38 -38,0" />
          <rect x="-8" y="-8" width="16" height="16" />
        </>
      );
      break;
    default:
      shapes = (
        <>
          <polygon points="0,-52 52,0 0,52 -52,0" />
          <polygon points="0,-38 38,0 0,38 -38,0" strokeDasharray="3 2.4" />
          <line x1="-58" y1="-58" x2="-40" y2="-40" />
          <line x1="58" y1="-58" x2="40" y2="-40" />
          <line x1="-58" y1="58" x2="-40" y2="40" />
          <line x1="58" y1="58" x2="40" y2="40" />
          <rect x="-6" y="-6" width="12" height="12" transform="rotate(45)" />
        </>
      );
  }
  return (
    <svg viewBox="-60 -60 120 120" {...common} aria-hidden="true">
      <title>조준선</title>
      {shapes}
    </svg>
  );
}

/** 눈썹 글자 양쪽의 점선·원·세로 막대 장식 */
function HudRule({ flip = false }: { flip?: boolean }) {
  return (
    <Box asChild aria-hidden="true" w="24" h="3" transform={flip ? "scaleX(-1)" : undefined}>
      <svg viewBox="0 0 96 12" fill="none" stroke="currentColor" strokeWidth="1">
        <title>장식 선</title>
        <path d="M0 6h10M16 6h12M34 6h4M44 6h22M72 6h8" strokeDasharray="1 0" />
        <circle cx="86" cy="6" r="2.4" />
        <path d="M95 0v12" />
      </svg>
    </Box>
  );
}

/**
 * 이벤트: 첫 화면(어느 행성이 당신을 부르나요?)에서 휠을 내리면 카메라가 물러나며 행성 지도가 열리고,
 * 그때부터 행성에 마우스를 올리거나 초점을 주면 정보 카드가 뜨고, 눌러 카테고리 할인으로 간다(Astral Frontier의 연출).
 */
export function EventPlanets({ planets }: { planets: PlanetSummary[] }) {
  const t = useTranslations("event");
  const tc = useTranslations("categories");
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRefs = useRef<Partial<Record<Category, HTMLAnchorElement | null>>>({});
  const tipRefs = useRef<Partial<Record<Category, HTMLSpanElement | null>>>({});
  const hoverRef = useRef<Category | null>(null);
  const [progress, setProgress] = useState(0);
  const [hovered, setHovered] = useState<Category | null>(null);
  const [webgl, setWebgl] = useState(true);
  const effectiveProgress = reducedMotion || !webgl ? 1 : progress;
  const mapReady = effectiveProgress > 0.65;

  // 스크롤 진행도(섹션 높이 250vh 동안 0 → 1)
  useEffect(() => {
    const onScroll = () => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      setProgress(THREE.MathUtils.clamp(-rect.top / Math.max(total, 1), 0, 1));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const progressRef = useRef(0);
  progressRef.current = effectiveProgress;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!supportsWebGL()) {
      setWebgl(false);
      return;
    }
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
    scene.add(createStarfield(1400, 90, 11));

    // 첫 화면 아래쪽의 큰 원반 행성(스크롤하면 아래로 빠짐)
    const home = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 96, 64),
      createPlanetMaterial({
        palette: ["#0c1430", "#27407a", "#b9c7f0"],
        bands: 0.2,
        seed: 9.1,
        atmosphere: "#8fa8ff",
      }),
    );
    home.position.set(0, -7.2, 0);
    scene.add(home);
    const ringGeometry = new THREE.RingGeometry(3.7, 3.73, 160);
    const homeRing = new THREE.Mesh(
      ringGeometry,
      new THREE.MeshBasicMaterial({
        color: "#8f7e77",
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    homeRing.position.copy(home.position);
    scene.add(homeRing);

    const materials = new Map<Category, THREE.ShaderMaterial>();
    const meshes = new Map<Category, THREE.Mesh>();
    const lines: THREE.Line[] = [];
    for (const category of CATEGORIES) {
      const layout = LAYOUT[category];
      const material = createPlanetMaterial(PLANET_LOOKS[category]);
      materials.set(category, material);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(layout.r, 64, 48), material);
      mesh.position.set(layout.x, layout.y, 0);
      scene.add(mesh);
      meshes.set(category, mesh);
      // 꼭짓점에서 행성으로 내려오는 점선 궤도
      const middle = new THREE.Vector3(layout.x * 0.35, (APEX.y + layout.y) / 2 + 0.6, 0);
      const curve = new THREE.QuadraticBezierCurve3(
        APEX,
        middle,
        new THREE.Vector3(layout.x, layout.y + layout.r, 0),
      );
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)),
        new THREE.LineDashedMaterial({
          color: "#8f7e77",
          dashSize: 0.08,
          gapSize: 0.07,
          transparent: true,
          opacity: 0,
        }),
      );
      line.computeLineDistances();
      scene.add(line);
      lines.push(line);
    }
    // 꼭짓점 위로 곧게 올라가는 선과 작은 원
    const trunk = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([APEX, new THREE.Vector3(0, 9, 0)]),
      new THREE.LineBasicMaterial({ color: "#8f7e77", transparent: true, opacity: 0 }),
    );
    scene.add(trunk);
    // 배경의 큰 동심 궤도 원
    const guides: THREE.Mesh[] = [];
    for (const radius of [6, 9.5, 13]) {
      const guide = new THREE.Mesh(
        new THREE.RingGeometry(radius, radius + 0.008, 200),
        new THREE.MeshBasicMaterial({
          color: "#8f7e77",
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
        }),
      );
      guide.position.set(0, 5.4 - radius * 0.2, -1);
      scene.add(guide);
      guides.push(guide);
    }

    const resize = () => {
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
      // 좁은 화면에서도 행성이 모두 들어오게 거리를 늘린다.
      camera.userData.fit = camera.aspect < 1.6 ? 1.6 / camera.aspect : 1;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    const start = performance.now();
    const projected = new THREE.Vector3();
    const draw = (now: number) => {
      const p = progressRef.current;
      const time = (now - start) / 1000;
      const eased = p * p * (3 - 2 * p);
      const fit = typeof camera.userData.fit === "number" ? camera.userData.fit : 1;
      camera.position.set(
        0,
        THREE.MathUtils.lerp(-3.6, 0, eased),
        THREE.MathUtils.lerp(7.5, 14 * Math.min(fit, 1.9), eased),
      );
      camera.lookAt(0, THREE.MathUtils.lerp(-4.5, 0, eased), 0);
      const reveal = THREE.MathUtils.clamp((p - 0.35) / 0.4, 0, 1);
      for (const line of lines) {
        if (line.material instanceof THREE.LineDashedMaterial) line.material.opacity = reveal * 0.5;
      }
      if (trunk.material instanceof THREE.LineBasicMaterial) trunk.material.opacity = reveal * 0.45;
      for (const guide of guides) {
        if (guide.material instanceof THREE.MeshBasicMaterial)
          guide.material.opacity = reveal * 0.2;
      }
      home.rotation.y = time * 0.03;
      // 지도 단계에서는 큰 원반 행성이 아래로 빠진다.
      home.position.y = THREE.MathUtils.lerp(-7.2, -16, eased);
      homeRing.position.y = home.position.y;
      for (const category of CATEGORIES) {
        const mesh = meshes.get(category);
        const material = materials.get(category);
        if (!mesh || !material) continue;
        mesh.rotation.y = time * 0.15;
        const active = hoverRef.current === category ? 1 : 0;
        const current = material.uniforms.uHighlight?.value;
        const next =
          (typeof current === "number" ? current : 0) +
          (active - (typeof current === "number" ? current : 0)) * 0.12;
        material.uniforms.uHighlight = { value: next };
        mesh.scale.setScalar((0.2 + reveal * 0.8) * (1 + next * 0.12));
        const button = buttonRefs.current[category];
        if (button) {
          mesh.getWorldPosition(projected);
          projected.project(camera);
          const x = ((projected.x + 1) / 2) * canvas.clientWidth;
          const y = ((1 - projected.y) / 2) * canvas.clientHeight;
          button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        }
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
    };
  }, []);

  const setHover = (category: Category | null) => {
    hoverRef.current = category;
    setHovered(category);
  };

  // 카드가 떠 있는 동안 Esc로 닫는다(마우스를 올려 둔 채로도 닫혀야 함).
  useEffect(() => {
    if (!hovered) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        hoverRef.current = null;
        setHovered(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hovered]);

  // 카드가 지도 밖으로 나가지 않게 세로 위치를 맞춘다.
  useLayoutEffect(() => {
    if (!hovered) return;
    const tip = tipRefs.current[hovered];
    const stage = stageRef.current;
    if (!tip || !stage) return;
    tip.style.setProperty("--shift", "0px");
    const bounds = stage.getBoundingClientRect();
    const box = tip.getBoundingClientRect();
    const top = Math.max(bounds.top + 84, 12);
    const bottom = bounds.bottom - 24;
    let shift = 0;
    if (box.top < top) shift = top - box.top;
    else if (box.bottom > bottom) shift = bottom - box.bottom;
    tip.style.setProperty("--shift", `${shift}px`);
  }, [hovered]);

  const focus = hovered ?? planets[0]?.category ?? "sunglasses";
  const focusIndex = CATEGORIES.indexOf(focus);
  const focusSummary = planets.find((planet) => planet.category === focus);
  const accent = hovered ? ACCENT[hovered] : null;
  const stats: [string, string][] = [
    [t("stats.category"), tc(`${focus}.name`)],
    [t("stats.items"), String(focusSummary?.dealCount ?? 0)],
    [t("stats.maxDeal"), `${focusSummary?.maxDiscount ?? 0}%`],
    [t("stats.orbit"), `0.0${focusIndex + 2}5 AU`],
  ];

  return (
    <Box
      ref={sectionRef}
      position="relative"
      h={reducedMotion || !webgl ? "auto" : "220vh"}
      bg="#000"
      color={TEXT}
      fontFamily={FONT}
    >
      <Box
        ref={stageRef}
        position={reducedMotion || !webgl ? "relative" : "sticky"}
        top="0"
        h="100dvh"
        minH="560px"
        overflow="hidden"
      >
        {/* 따뜻한 안개와 거친 질감 */}
        <Box
          aria-hidden="true"
          position="absolute"
          inset="0"
          pointerEvents="none"
          bgImage="radial-gradient(ellipse at 50% 45%, rgb(17,19,21) 0%, rgb(9,10,12) 58%, rgb(5,6,8) 100%)"
        />
        <Box
          aria-hidden="true"
          position="absolute"
          inset="0"
          pointerEvents="none"
          opacity="0.16"
          mixBlendMode="screen"
          style={{ backgroundImage: NOISE }}
        />
        {/* 레퍼런스의 page-light: 위·아래 가운데에서 번지는 빛 */}
        {["-60px", undefined].map((top) => (
          <Box
            key={top ?? "bottom"}
            aria-hidden="true"
            position="absolute"
            left="50%"
            ml="-128px"
            w="256px"
            h="99px"
            {...(top ? { top } : { bottom: "-40px" })}
            bg={LIGHT}
            mixBlendMode="screen"
            filter="blur(100px)"
            pointerEvents="none"
          />
        ))}
        {/* 행성에 올렸을 때 지도 전체에 번지는 그 행성의 색(레퍼런스의 hue 혼합) */}
        <Box
          aria-hidden="true"
          position="absolute"
          inset="0"
          pointerEvents="none"
          transition="opacity 0.6s, background-color 0.6s"
          mixBlendMode="hue"
          opacity={accent && mapReady ? 0.3 : 0}
          style={{ backgroundColor: accent ?? "transparent" }}
        />

        {webgl ? (
          <Box position="absolute" inset="0" aria-hidden="true">
            <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
          </Box>
        ) : null}

        {/* HUD 틀: 모서리 꺾쇠와 점선 격자 */}
        <Box asChild position="absolute" inset="0" w="100%" h="100%" pointerEvents="none">
          <svg fill="none" stroke={LINE} strokeWidth="1" aria-hidden="true">
            <title>HUD 격자</title>
            <g strokeDasharray="7 7">
              <line x1="6%" x2="6%" y1="0" y2="100%" />
              <line x1="32%" x2="32%" y1="0" y2="100%" />
              <line x1="71%" x2="71%" y1="0" y2="100%" />
              <line x1="86%" x2="86%" y1="0" y2="100%" />
              <line x1="0" x2="100%" y1="14%" y2="14%" />
              <line x1="0" x2="100%" y1="53%" y2="53%" />
              <line x1="0" x2="100%" y1="80%" y2="80%" />
            </g>
            <ellipse cx="50%" cy="118%" rx="70%" ry="62%" />
            <ellipse cx="50%" cy="-38%" rx="58%" ry="60%" strokeDasharray="2 6" />
          </svg>
        </Box>
        {[
          { top: "20px", left: "20px", borderTopWidth: "1px", borderLeftWidth: "1px" },
          { top: "20px", right: "20px", borderTopWidth: "1px", borderRightWidth: "1px" },
          { bottom: "20px", left: "20px", borderBottomWidth: "1px", borderLeftWidth: "1px" },
          { bottom: "20px", right: "20px", borderBottomWidth: "1px", borderRightWidth: "1px" },
        ].map((corner) => (
          <Box
            key={JSON.stringify(corner)}
            aria-hidden="true"
            position="absolute"
            w="14px"
            h="14px"
            borderColor={TEXT}
            pointerEvents="none"
            {...corner}
          />
        ))}

        <Flex
          position="absolute"
          top="28"
          left="8"
          right="8"
          justify="space-between"
          align="start"
          pointerEvents="none"
          zIndex="1"
        >
          <Box
            as="dl"
            w={{ base: "56", md: "72" }}
            fontFamily={FONT}
            fontSize="11px"
            letterSpacing="0.08em"
            textTransform="uppercase"
            color={GREEN}
            lineHeight="1.7"
            opacity={mapReady ? 1 : 0}
            transition="opacity 0.4s"
            aria-hidden={!mapReady}
          >
            {stats.map(([label, value]) => (
              <Flex key={label} align="baseline" gap="2">
                <dt>{label}</dt>
                <Box
                  aria-hidden="true"
                  flex="1"
                  minW="4"
                  borderBottomWidth="2px"
                  borderStyle="dotted"
                  borderColor="currentColor"
                  opacity="0.7"
                />
                <dd>{value}</dd>
              </Flex>
            ))}
          </Box>
          <Stack
            align="end"
            gap="2"
            opacity={mapReady ? 1 : 0}
            transition="opacity 0.4s"
            aria-hidden="true"
          >
            <Text
              fontSize={{ base: "5xl", md: "8xl" }}
              fontWeight="500"
              lineHeight="1"
              color={TEXT}
              letterSpacing="0.02em"
            >
              {t("counter", {
                current: String(focusIndex + 1).padStart(2, "0"),
                total: String(CATEGORIES.length).padStart(2, "0"),
              })}
            </Text>
            <HStack w="full" color={TEXT} gap="0">
              <Box w="3" h="3" rounded="full" borderWidth="1px" borderColor="currentColor" />
              <Box
                flex="1"
                borderTopWidth="1px"
                borderStyle="dashed"
                borderColor="currentColor"
                opacity="0.6"
              />
            </HStack>
          </Stack>
        </Flex>

        {/* 첫 화면 제목 */}
        <Stack
          position="absolute"
          top={{ base: "18%", md: "20%" }}
          left="0"
          right="0"
          align="center"
          textAlign="center"
          px="6"
          gap="3"
          opacity={
            reducedMotion || !webgl ? 1 : 1 - THREE.MathUtils.clamp(effectiveProgress / 0.4, 0, 1)
          }
          transform={`translateY(${-effectiveProgress * 80}px)`}
          pointerEvents="none"
          zIndex="1"
        >
          <HStack {...hudText} gap="3" color={TEXT}>
            <HudRule />
            <Text>{t("hudLeft")}</Text>
            <HudRule flip />
          </HStack>
          <Heading
            as="h1"
            fontFamily={FONT}
            fontSize={{ base: "4xl", md: "7xl" }}
            fontWeight="600"
            textTransform="uppercase"
            lineHeight="1.05"
            letterSpacing="0.03em"
            color={TEXT_STRONG}
            whiteSpace="pre-line"
          >
            {t("title")}
          </Heading>
          <Text
            fontSize={{ base: "lg", md: "2xl" }}
            fontWeight="600"
            letterSpacing="0.08em"
            textTransform="uppercase"
            color={TEXT}
          >
            {t("subtitle")}
          </Text>
          {!(reducedMotion || !webgl) ? (
            <HStack
              mt="4"
              pl="2"
              pr="5"
              py="2"
              gap="3"
              rounded="full"
              borderWidth="1px"
              borderStyle="dashed"
              borderColor="rgba(143,126,119,0.55)"
              {...hudText}
              fontSize="11px"
            >
              <Box asChild w="6" h="6" aria-hidden="true">
                <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="0.8">
                  <title>조준</title>
                  <circle r="10" />
                  <circle r="4.5" />
                  <circle r="1" />
                </svg>
              </Box>
              <Text>{t("scrollHint")}</Text>
            </HStack>
          ) : null}
        </Stack>

        {/* 행성 단추(지도 단계에서만 누를 수 있음) */}
        <Box position="absolute" inset="0" visibility={mapReady ? "visible" : "hidden"} zIndex="2">
          <Text srOnly>{t("mapReady")}</Text>
          <Box as="ul" listStyleType="none">
            {planets.map((planet, index) => {
              const layout = LAYOUT[planet.category];
              const active = hovered === planet.category;
              const size = `${Math.round(layout.r * 120 + 40)}px`;
              const tint = ACCENT[planet.category];
              const tipId = `planet-tip-${planet.category}`;
              const onRight = layout.x > 0;
              return (
                <li key={planet.category}>
                  <Link
                    asChild
                    position="absolute"
                    top={webgl ? "0" : `${20 + (index % 3) * 25}%`}
                    left={webgl ? "0" : `${20 + Math.floor(index / 3) * 40}%`}
                    w={size}
                    h={size}
                    display="grid"
                    placeItems="center"
                    rounded="full"
                    color={active ? tint : TEXT}
                    transition="color 0.4s"
                    _focusVisible={{ outline: "2px solid #62a642", outlineOffset: "6px" }}
                    _hover={{ textDecoration: "none" }}
                    onMouseEnter={() => setHover(planet.category)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(planet.category)}
                    onBlur={() => setHover(null)}
                  >
                    <NextLink
                      href={`/event/${planet.category}`}
                      ref={(element: HTMLAnchorElement | null) => {
                        buttonRefs.current[planet.category] = element;
                      }}
                      aria-label={t("planetLabel", {
                        planet: tc(`${planet.category}.planet`),
                        category: tc(`${planet.category}.name`),
                        max: planet.maxDiscount,
                      })}
                      aria-describedby={tipId}
                    >
                      {/* 조준선 */}
                      <Box
                        position="absolute"
                        inset="-34%"
                        transition="transform 0.9s ease, opacity 0.4s"
                        transform={active ? "rotate(45deg) scale(1.06)" : "rotate(0deg)"}
                        opacity={active ? 1 : 0.7}
                        aria-hidden="true"
                      >
                        <Reticle variant={index} />
                      </Box>

                      {/* 정보 카드(마우스를 올리거나 초점이 있을 때) */}
                      <Box
                        as="span"
                        id={tipId}
                        role="tooltip"
                        ref={(element: HTMLSpanElement | null) => {
                          tipRefs.current[planet.category] = element;
                        }}
                        display="block"
                        position="absolute"
                        top="50%"
                        {...(onRight
                          ? { right: "calc(100% + 38px)" }
                          : { left: "calc(100% + 38px)" })}
                        w="292px"
                        p="3"
                        textAlign="left"
                        cursor="pointer"
                        bg="rgba(0,0,0,0.82)"
                        borderWidth="1px"
                        borderStyle="dashed"
                        borderColor={TEXT}
                        borderBottomRightRadius="18px"
                        color={TEXT}
                        visibility={active ? "visible" : "hidden"}
                        opacity={active ? 1 : 0}
                        transition="opacity 0.3s, visibility 0.3s"
                        style={{ transform: "translateY(calc(-50% + var(--shift, 0px)))" }}
                      >
                        <Flex as="span" gap="3" align="start">
                          <Box
                            as="span"
                            display="block"
                            w="5"
                            fontFamily={FONT}
                            fontSize="13px"
                            fontWeight="600"
                            lineHeight="1.4"
                          >
                            <Box as="span" display="block" color={tint}>
                              {String(index + 1).padStart(2, "0")}
                            </Box>
                            <Box as="span" display="block">
                              {String(CATEGORIES.length).padStart(2, "0")}
                            </Box>
                          </Box>
                          <Box as="span" display="block" flex="1" minW="0">
                            <Box
                              as="span"
                              display="block"
                              position="relative"
                              h="140px"
                              bg="#1a1917"
                              overflow="hidden"
                            >
                              <Image
                                src={productImagePath(planet.coverSlug)}
                                alt=""
                                fill
                                sizes="240px"
                                style={{ objectFit: "cover" }}
                              />
                            </Box>
                            <Flex as="span" align="center" gap="2" mt="3">
                              <Box
                                as="span"
                                fontFamily={FONT}
                                fontSize="sm"
                                fontWeight="600"
                                letterSpacing="0.06em"
                                textTransform="uppercase"
                                color={tint}
                              >
                                {tc(`${planet.category}.planet`)}
                              </Box>
                              <Box
                                as="span"
                                aria-hidden="true"
                                flex="1"
                                borderTopWidth="1px"
                                borderStyle="dashed"
                                borderColor="currentColor"
                                opacity="0.55"
                              />
                            </Flex>
                            <Box as="span" display="block" mt="2" fontSize="12px" lineHeight="1.55">
                              {tc(`${planet.category}.blurb`)}
                            </Box>
                            <Box
                              as="span"
                              display="block"
                              mt="1"
                              fontSize="12px"
                              lineHeight="1.55"
                              color={TEXT_STRONG}
                            >
                              {t("tooltip.deals", {
                                count: planet.dealCount,
                                max: planet.maxDiscount,
                              })}
                            </Box>
                            <Box
                              as="span"
                              display="block"
                              mt="2"
                              fontFamily={FONT}
                              fontSize="11px"
                              letterSpacing="0.14em"
                              textTransform="uppercase"
                              color={tint}
                            >
                              {t("tooltip.enter")} →
                            </Box>
                          </Box>
                        </Flex>
                      </Box>
                    </NextLink>
                  </Link>
                </li>
              );
            })}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
