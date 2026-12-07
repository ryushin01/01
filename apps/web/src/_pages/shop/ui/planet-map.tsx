"use client";

/**
 * 쇼핑몰의 지형 지도(three.js): 화성 같은 땅 위를 끌어 움직이고 확대하며 카테고리 "착륙 지점"을 고른다.
 * 3D는 배경이고, 지점 표식은 그 위에 겹쳐 놓은 진짜 <button>이다. 프레임마다 3D 좌표를 화면 좌표로 바꿔 버튼을 옮긴다.
 */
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
import { type KeyboardEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { LuLocateFixed, LuMinus, LuPlus } from "react-icons/lu";
import * as THREE from "three";
import { CATEGORIES, type Category, ProductCard, productsIn } from "@/entities/product";
import { supportsWebGL, useReducedMotion } from "@/shared/lib";
import { createStarfield, disposeStage, fitToCanvas, toCanvasPoint } from "@/shared/lib/three";
import { type Crater, createTerrain, heightAt } from "./terrain";

// 카테고리별 착륙 지점(지형 위의 x·z 좌표). 테스트가 표식 위치를 확인하려고 내보낸다.
export const SITES: Record<Category, { x: number; z: number }> = {
  sunglasses: { x: -9, z: -6 },
  suits: { x: 2, z: -9 },
  ties: { x: 10, z: -3 },
  bracelets: { x: -7, z: 6 },
  rings: { x: 3, z: 3 },
  necklaces: { x: 11, z: 8 },
};

// 지형에 팬 크레이터들(위치·반지름·깊이). 앞의 셋은 착륙 지점과 같은 자리다.
const CRATERS: Crater[] = [
  { x: -9, z: -6, radius: 2.6, depth: 1.1 },
  { x: 3, z: 3, radius: 3.2, depth: 1.3 },
  { x: 11, z: 8, radius: 2.2, depth: 0.9 },
  { x: -14, z: 10, radius: 4, depth: 1.4 },
  { x: 15, z: -12, radius: 3.4, depth: 1.2 },
  { x: -3, z: 13, radius: 1.6, depth: 0.7 },
  { x: -16, z: -14, radius: 2.4, depth: 0.9 },
];

// 카메라 거리의 최소·최대(확대·축소 한계)와 지도 가장자리(더 못 가는 범위)
const MIN_DISTANCE = 9;
const MAX_DISTANCE = 38;
const BOUND = 18;

// 보는 자리: 바라보는 지점(x, z)과 카메라 거리
interface View {
  x: number;
  z: number;
  distance: number;
}
// 처음 보는 자리(지도 전체가 보이는 거리)
const HOME: View = { x: 1, z: 0, distance: 30 };

/**
 * 행성 01 지도.
 * 지점 표식은 실제 <button>이라 Tab으로 고를 수 있고, 지도 옆에는 같은 카테고리 링크 목록이 늘 있다.
 * 방향키로 움직이고 +/-로 확대·축소할 수 있다(끌기·휠을 못 쓰는 사용자를 위한 같은 기능).
 */
export function PlanetMap() {
  const t = useTranslations("shop");
  const tc = useTranslations("categories");
  const reducedMotion = useReducedMotion();
  // canvasRef: 3D 캔버스, markerRefs: 카테고리별 표식 버튼(그리기 루프가 직접 옮긴다)
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRefs = useRef<Partial<Record<Category, HTMLButtonElement | null>>>({});
  // viewRef: 지금 카메라가 보는 자리, targetRef: 가려는 자리. 프레임마다 view가 target으로 조금씩 다가간다(부드러운 이동).
  // 60분의 1초마다 바뀌는 값이라 state에 두면 그때마다 화면 전체를 다시 그리게 된다. 그래서 ref에 둔다.
  const viewRef = useRef<View>({ ...HOME });
  const targetRef = useRef<View>({ ...HOME });
  const [selected, setSelected] = useState<Category | null>(null);
  const [webgl, setWebgl] = useState(true);
  // 그리기 루프는 처음 한 번만 만들지만 "지금 고른 지점"은 최신 값을 읽어야 한다.
  // useEffectEvent로 만든 함수는 이펙트를 다시 돌리지 않고도 언제나 최신 렌더의 값을 읽는다.
  const currentSite = useEffectEvent(() => selected);

  /**
   * 카메라를 그 자리로 보낸다. 범위를 벗어나지 않게 가두고, 동작 줄이기에서는 미끄러지지 않고 바로 옮긴다.
   */
  const flyTo = (view: View) => {
    targetRef.current = {
      x: THREE.MathUtils.clamp(view.x, -BOUND, BOUND),
      z: THREE.MathUtils.clamp(view.z, -BOUND, BOUND),
      distance: THREE.MathUtils.clamp(view.distance, MIN_DISTANCE, MAX_DISTANCE),
    };
    if (reducedMotion) viewRef.current = { ...targetRef.current };
  };

  /**
   * 착륙 지점을 고른다: 패널에 그 카테고리를 보여 주고, 카메라를 그 지점 가까이로 보낸다.
   */
  const select = (category: Category) => {
    setSelected(category);
    const site = SITES[category];
    flyTo({ x: site.x, z: site.z + 2, distance: 14 });
  };

  // 장면을 만들고 그리기·조작을 시작한다(마운트할 때 한 번).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // WebGL이 없으면 3D 없이 그러데이션 배경 위에 표식 버튼만 놓는다.
    if (!supportsWebGL()) {
      setWebgl(false);
      return;
    }
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // 배경색과 안개(멀수록 흐려져 깊이감이 난다)
    renderer.setClearColor("#060508");
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#1a0d08", 30, 70);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
    scene.add(createTerrain(48, 220, CRATERS));
    scene.add(createStarfield(600, 120, 3));
    // 햇빛(방향이 있는 빛)과 은은한 주변광
    const sun = new THREE.DirectionalLight("#ffe7d2", 2.4);
    sun.position.set(-20, 18, 10);
    scene.add(sun, new THREE.AmbientLight("#6b4a3a", 0.7));

    // 고른 지점을 둘러싸는 착륙 타원(점선). 처음에는 숨겨 둔다.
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

    const stopFitting = fitToCanvas(renderer, camera, canvas);

    let frame = 0;
    const projected = new THREE.Vector3();
    // 그리기 루프: 프레임마다 카메라를 옮기고, 표식 버튼을 3D 위치에 맞춘 뒤 한 장을 그린다.
    const draw = () => {
      const view = viewRef.current;
      const target = targetRef.current;
      // 남은 거리의 8%씩 다가간다(멀수록 빠르고 가까울수록 느려지는 감속 이동).
      const ease = 0.08;
      view.x += (target.x - view.x) * ease;
      view.z += (target.z - view.z) * ease;
      view.distance += (target.distance - view.distance) * ease;
      // 위에서 비스듬히(약 55도) 내려다본다.
      camera.position.set(view.x, view.distance * 0.82, view.z + view.distance * 0.58);
      camera.lookAt(view.x, 0, view.z);
      const current = currentSite();
      // 고른 지점이 있으면 착륙 타원을 그 자리의 땅 높이에 맞춰 놓는다.
      ellipse.visible = current !== null;
      if (current) {
        const site = SITES[current];
        ellipse.position.set(site.x, heightAt(site.x, site.z, CRATERS) + 0.15, site.z);
      }
      // 표식 버튼을 3D 지점의 화면 좌표로 옮긴다. 화면 밖이거나 카메라 뒤면 숨긴다(visibility: hidden이면 Tab으로도 가지 않는다).
      for (const category of CATEGORIES) {
        const marker = markerRefs.current[category];
        if (!marker) continue;
        const site = SITES[category];
        const { x, y, inFront } = toCanvasPoint(
          projected.set(site.x, heightAt(site.x, site.z, CRATERS) + 0.2, site.z),
          camera,
          canvas,
        );
        const visible =
          inFront &&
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

    // 끌어서 움직이기. 포인터 이벤트는 마우스·터치·펜을 한 가지 방식으로 다룬다.
    let dragging: { x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => {
      dragging = { x: event.clientX, y: event.clientY };
      // setPointerCapture: 끄는 동안 포인터가 캔버스 밖으로 나가도 이벤트를 계속 받는다.
      canvas.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      // 화면에서 움직인 픽셀을 지형의 거리로 바꾼다(멀리서 볼수록 같은 픽셀이 더 먼 거리다).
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
        // 끄는 동안에는 미끄러지지 않고 손을 바로 따라오게 view도 함께 옮긴다.
        x: THREE.MathUtils.clamp(next.x, -BOUND, BOUND),
        z: THREE.MathUtils.clamp(next.z, -BOUND, BOUND),
      };
      viewRef.current = { ...viewRef.current, x: targetRef.current.x, z: targetRef.current.z };
    };
    const onUp = () => {
      dragging = null;
    };
    // 휠: 페이지 스크롤 대신 지도를 확대·축소한다(preventDefault를 쓰려고 passive: false).
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const next = THREE.MathUtils.clamp(
        targetRef.current.distance * (event.deltaY > 0 ? 1.12 : 0.89),
        MIN_DISTANCE,
        MAX_DISTANCE,
      );
      targetRef.current = { ...targetRef.current, distance: next };
    };
    // 리스너를 신호 하나에 묶어 두면 떠날 때 abort() 한 번으로 모두 뗀다(짝을 빠뜨릴 일이 없다).
    const listeners = new AbortController();
    const { signal } = listeners;
    canvas.addEventListener("pointerdown", onDown, { signal });
    canvas.addEventListener("pointermove", onMove, { signal });
    canvas.addEventListener("pointerup", onUp, { signal });
    canvas.addEventListener("pointercancel", onUp, { signal });
    canvas.addEventListener("wheel", onWheel, { passive: false, signal });
    // 정리: 루프 중단, 크기 지켜보기 중단, 리스너 떼기, GPU 자원 내리기
    return () => {
      cancelAnimationFrame(frame);
      stopFitting();
      listeners.abort();
      disposeStage(renderer, scene);
    };
  }, []);

  /**
   * 확대(1보다 작은 값)·축소(1보다 큰 값)
   */
  const zoom = (factor: number) =>
    flyTo({ ...targetRef.current, distance: targetRef.current.distance * factor });
  /**
   * 키보드 조작: 방향키로 이동, +(또는 =)로 확대, -로 축소
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = targetRef.current.distance * 0.08;
    // 키 이름 → [x 이동, z 이동]. 표로 두면 if를 네 번 쓰지 않아도 된다.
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

  // 패널에 보일 상품(고른 카테고리의 앞 네 개)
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
        {/* 지도 영역. 좁은 화면(세로 배치)에서 flex="1"이면 기준 크기가 0이 되어 지도 높이가 0으로 접히므로 "none"으로 둔다. */}
        {/* role="region" + 이름 + 설명: 키보드로 초점을 줄 수 있는 "행성 지도" 영역임을 알리고, 조작법(방향키·+/-)을 읽어 준다. */}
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
          {/* 착륙 지점 표식. WebGL이 있으면 그리기 루프가 옮기고, 없으면 격자 자리에 고정해 놓는다. */}
          {CATEGORIES.map((category, index) => (
            <Button
              key={category}
              // ref 콜백: 버튼 요소를 카테고리별로 모아 둔다.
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
              // 확대·축소·처음 위치 버튼(아이콘만 있어 aria-label로 이름을 준다)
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
                setSelected(null);
                flyTo(HOME);
              }}
            >
              <LuLocateFixed aria-hidden="true" />
            </IconButton>
          </Stack>
        </Box>

        {/* 고른 구역 패널. role="status"라 지점을 고르면 "반지 구역, 상품 8개"처럼 읽어 준다. */}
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
                    {/* 같은 상품이 아래 "새로 들어온 상품"에도 나올 수 있어 전환 이름이 겹치지 않게 끈다 */}
                    <ProductCard product={product} morph={false} />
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
