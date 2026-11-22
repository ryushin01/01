"use client";

import { Box, Flex, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { CATEGORIES, type Category } from "@/entities/product";
import { supportsWebGL, useReducedMotion } from "@/shared/lib";
import { createPlanetMaterial, createStarfield, PLANET_LOOKS } from "@/shared/lib/three";

export interface PlanetSummary {
  category: Category;
  dealCount: number;
  maxDiscount: number;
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

const hudText = {
  fontFamily: "mono",
  fontSize: "xs",
  letterSpacing: "0.18em",
  textTransform: "uppercase",
} as const;

/**
 * 이벤트: 첫 화면(어느 행성이 당신을 부르나요?)에서 휠을 내리면 카메라가 물러나며 행성 지도가 열리고,
 * 그때부터 행성에 마우스를 올려 정보를 보고 눌러 카테고리 할인으로 간다(Astral Frontier의 연출).
 */
export function EventPlanets({ planets }: { planets: PlanetSummary[] }) {
  const t = useTranslations("event");
  const tc = useTranslations("categories");
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRefs = useRef<Partial<Record<Category, HTMLAnchorElement | null>>>({});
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
    const ringGeometry = new THREE.RingGeometry(3.7, 3.85, 160);
    const homeRing = new THREE.Mesh(
      ringGeometry,
      new THREE.MeshBasicMaterial({
        color: "#c8c3d8",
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
          color: "#d8d2c4",
          dashSize: 0.12,
          gapSize: 0.1,
          transparent: true,
          opacity: 0,
        }),
      );
      line.computeLineDistances();
      scene.add(line);
      lines.push(line);
    }
    // 배경의 큰 동심 궤도 원
    const guides: THREE.Mesh[] = [];
    for (const radius of [6, 9.5, 13]) {
      const guide = new THREE.Mesh(
        new THREE.RingGeometry(radius, radius + 0.012, 200),
        new THREE.MeshBasicMaterial({
          color: "#8a8478",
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
        if (line.material instanceof THREE.LineDashedMaterial)
          line.material.opacity = reveal * 0.65;
      }
      for (const guide of guides) {
        if (guide.material instanceof THREE.MeshBasicMaterial)
          guide.material.opacity = reveal * 0.25;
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
  const focus = hovered ?? planets[0]?.category ?? "sunglasses";
  const focusIndex = CATEGORIES.indexOf(focus);
  const focusSummary = planets.find((planet) => planet.category === focus);

  return (
    <Box
      ref={sectionRef}
      position="relative"
      h={reducedMotion || !webgl ? "auto" : "220vh"}
      bg="#07070a"
      color="#d8d0c2"
    >
      <Box
        position={reducedMotion || !webgl ? "relative" : "sticky"}
        top="0"
        h="100dvh"
        minH="560px"
        overflow="hidden"
        bgImage="radial-gradient(ellipse at 50% 0%, rgba(120,120,140,0.18), transparent 60%)"
      >
        {webgl ? (
          <Box position="absolute" inset="0" aria-hidden="true">
            <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
          </Box>
        ) : null}

        {/* HUD 틀: 모서리 선과 위 띠 */}
        <Box
          aria-hidden="true"
          position="absolute"
          inset="4"
          borderWidth="1px"
          borderColor="whiteAlpha.200"
          pointerEvents="none"
        />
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
            {...hudText}
            color="#8fe39a"
            lineHeight="1.8"
            opacity={mapReady ? 1 : 0}
            transition="opacity 0.4s"
            aria-hidden={!mapReady}
          >
            <HStack gap="3">
              <dt>{t("stats.category")}</dt>
              <dd>{tc(`${focus}.name`)}</dd>
            </HStack>
            <HStack gap="3">
              <dt>{t("stats.items")}</dt>
              <dd>{focusSummary?.dealCount ?? 0}</dd>
            </HStack>
            <HStack gap="3">
              <dt>{t("stats.maxDeal")}</dt>
              <dd>{focusSummary?.maxDiscount ?? 0}%</dd>
            </HStack>
            <HStack gap="3">
              <dt>{t("stats.orbit")}</dt>
              <dd>0.0{focusIndex + 2}5 AU</dd>
            </HStack>
          </Box>
          <Text
            fontSize={{ base: "4xl", md: "7xl" }}
            fontWeight="800"
            lineHeight="1"
            color="#b9ad9c"
            opacity={mapReady ? 1 : 0}
            transition="opacity 0.4s"
            aria-hidden="true"
            letterSpacing="0.04em"
          >
            {t("counter", {
              current: String(focusIndex + 1).padStart(2, "0"),
              total: String(CATEGORIES.length).padStart(2, "0"),
            })}
          </Text>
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
          <HStack {...hudText} gap="3" color="#b9ad9c">
            <Box
              aria-hidden="true"
              w="16"
              borderTopWidth="1px"
              borderStyle="dashed"
              borderColor="currentColor"
            />
            <Text>{t("hudLeft")}</Text>
            <Box
              aria-hidden="true"
              w="16"
              borderTopWidth="1px"
              borderStyle="dashed"
              borderColor="currentColor"
            />
          </HStack>
          <Heading
            as="h1"
            fontSize={{ base: "4xl", md: "7xl" }}
            fontWeight="800"
            textTransform="uppercase"
            lineHeight="1"
            letterSpacing="0.04em"
            color="#c9bfae"
            whiteSpace="pre-line"
          >
            {t("title")}
          </Heading>
          <Text
            fontSize={{ base: "lg", md: "2xl" }}
            fontWeight="700"
            letterSpacing="0.08em"
            textTransform="uppercase"
            color="#b9ad9c"
          >
            {t("subtitle")}
          </Text>
          {!(reducedMotion || !webgl) ? (
            <Text
              mt="4"
              px="5"
              py="2"
              rounded="full"
              borderWidth="1px"
              borderStyle="dashed"
              borderColor="whiteAlpha.500"
              {...hudText}
            >
              {t("scrollHint")}
            </Text>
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
                    color="#e9e1d3"
                    _focusVisible={{ outline: "2px solid #8fe39a", outlineOffset: "4px" }}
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
                    >
                      {/* 조준선(삼각형·점선 원) */}
                      <Box
                        asChild
                        position="absolute"
                        inset="-14px"
                        transition="transform 0.4s, opacity 0.4s"
                        transform={active ? "rotate(60deg) scale(1.05)" : "rotate(0deg)"}
                        opacity={active ? 1 : 0.55}
                        aria-hidden="true"
                      >
                        <svg
                          viewBox="0 0 100 100"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="0.6"
                        >
                          <title>조준선</title>
                          <circle cx="50" cy="50" r="46" strokeDasharray="3 3" />
                          <polygon points="50,6 88,72 12,72" />
                          <rect x="44" y="44" width="12" height="12" />
                          <line x1="50" y1="0" x2="50" y2="8" />
                          <line x1="50" y1="92" x2="50" y2="100" />
                        </svg>
                      </Box>
                      <Text
                        as="span"
                        position="absolute"
                        top="100%"
                        mt="3"
                        whiteSpace="nowrap"
                        {...hudText}
                        bg="rgba(7,7,10,0.8)"
                        px="2"
                        py="1"
                        opacity={active ? 1 : 0.85}
                        aria-hidden="true"
                      >
                        {tc(`${planet.category}.planet`)} · -{planet.maxDiscount}%
                      </Text>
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
