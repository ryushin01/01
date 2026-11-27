"use client";

import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Link,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { LuLocateFixed, LuMinus, LuPlus } from "react-icons/lu";
import * as THREE from "three";
import { CATEGORIES, type Category, ProductCard, productsIn } from "@/entities/product";
import { supportsWebGL, useReducedMotion } from "@/shared/lib";
import { createStarfield } from "@/shared/lib/three";
import { type Crater, createTerrain, heightAt } from "./terrain";

/** 카테고리별 착륙 지점(지형 좌표) */
export const SITES: Record<Category, { x: number; z: number }> = {
  sunglasses: { x: -9, z: -6 },
  suits: { x: 2, z: -9 },
  ties: { x: 10, z: -3 },
  bracelets: { x: -7, z: 6 },
  rings: { x: 3, z: 3 },
  necklaces: { x: 11, z: 8 },
};

const CRATERS: Crater[] = [
  { x: -9, z: -6, radius: 2.6, depth: 1.1 },
  { x: 3, z: 3, radius: 3.2, depth: 1.3 },
  { x: 11, z: 8, radius: 2.2, depth: 0.9 },
  { x: -14, z: 10, radius: 4, depth: 1.4 },
  { x: 15, z: -12, radius: 3.4, depth: 1.2 },
  { x: -3, z: 13, radius: 1.6, depth: 0.7 },
  { x: -16, z: -14, radius: 2.4, depth: 0.9 },
];

const MIN_DISTANCE = 9;
const MAX_DISTANCE = 38;
const BOUND = 18;

interface View {
  x: number;
  z: number;
  distance: number;
}
const HOME: View = { x: 1, z: 0, distance: 30 };

/**
 * 행성 01 지도: 지형 위를 끌어 움직이고 확대하며 카테고리 착륙 지점을 고른다(windowtomars의 지형 지도).
 * 지점 표식은 실제 <button>이라 Tab으로 고를 수 있고, 지도 아래 같은 목록이 늘 있다.
 */
export function PlanetMap() {
  const t = useTranslations("shop");
  const tc = useTranslations("categories");
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRefs = useRef<Partial<Record<Category, HTMLButtonElement | null>>>({});
  const viewRef = useRef<View>({ ...HOME });
  const targetRef = useRef<View>({ ...HOME });
  const selectedRef = useRef<Category | null>(null);
  const [selected, setSelected] = useState<Category | null>(null);
  const [webgl, setWebgl] = useState(true);

  const flyTo = (view: View) => {
    targetRef.current = {
      x: THREE.MathUtils.clamp(view.x, -BOUND, BOUND),
      z: THREE.MathUtils.clamp(view.z, -BOUND, BOUND),
      distance: THREE.MathUtils.clamp(view.distance, MIN_DISTANCE, MAX_DISTANCE),
    };
    if (reducedMotion) viewRef.current = { ...targetRef.current };
  };

  const select = (category: Category) => {
    selectedRef.current = category;
    setSelected(category);
    const site = SITES[category];
    flyTo({ x: site.x, z: site.z + 2, distance: 14 });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!supportsWebGL()) {
      setWebgl(false);
      return;
    }
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor("#060508");
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#1a0d08", 30, 70);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
    scene.add(createTerrain(48, 220, CRATERS));
    scene.add(createStarfield(600, 120, 3));
    const sun = new THREE.DirectionalLight("#ffe7d2", 2.4);
    sun.position.set(-20, 18, 10);
    scene.add(sun, new THREE.AmbientLight("#6b4a3a", 0.7));

    // 고른 지점의 착륙 타원(점선)
    const ellipsePoints = new THREE.EllipseCurve(
      0,
      0,
      2.4,
      1.6,
      0,
      Math.PI * 2,
      false,
      0.3,
    ).getPoints(96);
    const ellipse = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(
        ellipsePoints.map((point) => new THREE.Vector3(point.x, 0, point.y)),
      ),
      new THREE.LineDashedMaterial({
        color: "#ffffff",
        dashSize: 0.3,
        gapSize: 0.2,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
      }),
    );
    ellipse.computeLineDistances();
    ellipse.visible = false;
    scene.add(ellipse);

    const resize = () => {
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    const projected = new THREE.Vector3();
    const draw = () => {
      const view = viewRef.current;
      const target = targetRef.current;
      const ease = 0.08;
      view.x += (target.x - view.x) * ease;
      view.z += (target.z - view.z) * ease;
      view.distance += (target.distance - view.distance) * ease;
      // 위에서 비스듬히(약 55°) 내려다본다.
      camera.position.set(view.x, view.distance * 0.82, view.z + view.distance * 0.58);
      camera.lookAt(view.x, 0, view.z);
      const current = selectedRef.current;
      ellipse.visible = current !== null;
      if (current) {
        const site = SITES[current];
        ellipse.position.set(site.x, heightAt(site.x, site.z, CRATERS) + 0.15, site.z);
      }
      for (const category of CATEGORIES) {
        const marker = markerRefs.current[category];
        if (!marker) continue;
        const site = SITES[category];
        projected.set(site.x, heightAt(site.x, site.z, CRATERS) + 0.2, site.z).project(camera);
        const x = ((projected.x + 1) / 2) * canvas.clientWidth;
        const y = ((1 - projected.y) / 2) * canvas.clientHeight;
        const visible =
          projected.z < 1 &&
          x > -40 &&
          x < canvas.clientWidth + 40 &&
          y > -40 &&
          y < canvas.clientHeight + 40;
        marker.style.transform = `translate(${x}px, ${y}px)`;
        marker.style.visibility = visible ? "visible" : "hidden";
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    // 끌어서 움직이기
    let dragging: { x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => {
      dragging = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      const scale = viewRef.current.distance / canvas.clientHeight;
      const dx = (event.clientX - dragging.x) * scale * 1.2;
      const dz = (event.clientY - dragging.y) * scale * 1.6;
      dragging = { x: event.clientX, y: event.clientY };
      const next = {
        ...targetRef.current,
        x: targetRef.current.x - dx,
        z: targetRef.current.z - dz,
      };
      targetRef.current = {
        ...next,
        x: THREE.MathUtils.clamp(next.x, -BOUND, BOUND),
        z: THREE.MathUtils.clamp(next.z, -BOUND, BOUND),
      };
      viewRef.current = { ...viewRef.current, x: targetRef.current.x, z: targetRef.current.z };
    };
    const onUp = () => {
      dragging = null;
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const next = THREE.MathUtils.clamp(
        targetRef.current.distance * (event.deltaY > 0 ? 1.12 : 0.89),
        MIN_DISTANCE,
        MAX_DISTANCE,
      );
      targetRef.current = { ...targetRef.current, distance: next };
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      renderer.dispose();
    };
  }, []);

  const zoom = (factor: number) =>
    flyTo({ ...targetRef.current, distance: targetRef.current.distance * factor });
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = targetRef.current.distance * 0.08;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      flyTo({
        ...targetRef.current,
        x: targetRef.current.x + move[0],
        z: targetRef.current.z + move[1],
      });
    } else if (event.key === "+" || event.key === "=") zoom(0.85);
    else if (event.key === "-") zoom(1.18);
  };

  const products = selected ? productsIn(selected).slice(0, 4) : [];

  return (
    <Box
      as="section"
      id="planet-map"
      aria-labelledby="planet-map-title"
      bg="#060508"
      color="#f2ece2"
      scrollMarginTop="16"
    >
      <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} pt="12" gap="2">
        <Heading as="h2" id="planet-map-title" size="2xl" fontWeight="500" tabIndex={-1}>
          {t("mapTitle")}
        </Heading>
        <Text color="#c8bfb1" id="planet-map-help">
          {t("mapHelp")}
        </Text>
      </Stack>
      <Flex
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        py="6"
        gap="6"
        direction={{ base: "column", lg: "row" }}
      >
        {/* 지도 */}
        {/* 좁은 화면(세로 배치)에서 flex="1"이면 기준 크기가 0이 되어 지도 높이가 0으로 접힌다. */}
        <Box
          position="relative"
          flex={{ base: "none", lg: "1" }}
          h={{ base: "60vh", md: "640px" }}
          rounded="xl"
          overflow="hidden"
          borderWidth="1px"
          borderColor="whiteAlpha.300"
          role="region"
          aria-label={t("mapTitle")}
          aria-describedby="planet-map-help"
          tabIndex={0}
          onKeyDown={onKeyDown}
          bg={webgl ? undefined : "radial-gradient(circle at 40% 40%, #b8572a, #3a160a 70%)"}
        >
          {webgl ? (
            <Box
              position="absolute"
              inset="0"
              aria-hidden="true"
              cursor="grab"
              touchAction="none"
              _active={{ cursor: "grabbing" }}
            >
              <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
            </Box>
          ) : null}
          {/* 착륙 지점 표식 */}
          {CATEGORIES.map((category, index) => (
            <Button
              key={category}
              ref={(element: HTMLButtonElement | null) => {
                markerRefs.current[category] = element;
              }}
              position="absolute"
              top={webgl ? "0" : `${15 + (index % 3) * 30}%`}
              left={webgl ? "0" : `${15 + Math.floor(index / 3) * 45}%`}
              size="xs"
              rounded="full"
              bg={selected === category ? "#e0692a" : "rgba(10,10,14,0.82)"}
              color={selected === category ? "#0b0b10" : "#f2ece2"}
              borderWidth="1px"
              borderColor={selected === category ? "#e0692a" : "whiteAlpha.700"}
              fontWeight="800"
              letterSpacing="0.06em"
              marginLeft="-2"
              marginTop="-3"
              minH="7"
              aria-pressed={selected === category}
              onClick={() => select(category)}
              _hover={{ bg: "#e0692a", color: "#0b0b10" }}
            >
              <Box as="span" w="2" h="2" rounded="full" bg="currentColor" aria-hidden="true" />
              {tc(`${category}.name`)}
            </Button>
          ))}
          <Stack position="absolute" right="3" bottom="3" gap="2">
            <IconButton
              aria-label={t("zoomIn")}
              size="sm"
              rounded="full"
              bg="rgba(10,10,14,0.85)"
              color="#f2ece2"
              borderWidth="1px"
              borderColor="whiteAlpha.600"
              onClick={() => zoom(0.8)}
            >
              <LuPlus aria-hidden="true" />
            </IconButton>
            <IconButton
              aria-label={t("zoomOut")}
              size="sm"
              rounded="full"
              bg="rgba(10,10,14,0.85)"
              color="#f2ece2"
              borderWidth="1px"
              borderColor="whiteAlpha.600"
              onClick={() => zoom(1.25)}
            >
              <LuMinus aria-hidden="true" />
            </IconButton>
            <IconButton
              aria-label={t("resetView")}
              size="sm"
              rounded="full"
              bg="rgba(10,10,14,0.85)"
              color="#f2ece2"
              borderWidth="1px"
              borderColor="whiteAlpha.600"
              onClick={() => {
                selectedRef.current = null;
                setSelected(null);
                flyTo(HOME);
              }}
            >
              <LuLocateFixed aria-hidden="true" />
            </IconButton>
          </Stack>
        </Box>

        {/* 고른 구역 패널 */}
        <Box w={{ base: "full", lg: "96" }} role="status" aria-live="polite">
          {selected ? (
            <Stack
              gap="4"
              bg="#0d0c10"
              borderWidth="1px"
              borderColor="whiteAlpha.300"
              rounded="xl"
              p="5"
            >
              <Text fontSize="xs" letterSpacing="0.2em" color="#ff9a5c" textTransform="uppercase">
                {t("sites")} · {tc(`${selected}.planet`)}
              </Text>
              <Heading as="h3" size="xl" fontWeight="600">
                {t("site", { name: tc(`${selected}.name`), count: productsIn(selected).length })}
              </Heading>
              <Text color="#c8bfb1">{tc(`${selected}.blurb`)}</Text>
              <SimpleGrid as="ul" listStyleType="none" columns={2} gap="3" color="fg">
                {products.map((product) => (
                  <li key={product.slug}>
                    <ProductCard product={product} />
                  </li>
                ))}
              </SimpleGrid>
              <Link asChild color="#ff9a5c" fontWeight="700">
                <NextLink href={`/shop/category/${selected}`}>
                  {t("viewAll", { name: tc(`${selected}.name`) })} →
                </NextLink>
              </Link>
            </Stack>
          ) : (
            <Stack
              gap="3"
              p="5"
              borderWidth="1px"
              borderStyle="dashed"
              borderColor="whiteAlpha.400"
              rounded="xl"
            >
              <Text fontWeight="700">{t("sites")}</Text>
              <HStack as="ul" listStyleType="none" wrap="wrap" gap="2">
                {CATEGORIES.map((category) => (
                  <li key={category}>
                    <Link asChild color="#f2ece2" textDecoration="underline">
                      <NextLink href={`/shop/category/${category}`}>
                        {tc(`${category}.name`)}
                      </NextLink>
                    </Link>
                  </li>
                ))}
              </HStack>
            </Stack>
          )}
        </Box>
      </Flex>
    </Box>
  );
}
