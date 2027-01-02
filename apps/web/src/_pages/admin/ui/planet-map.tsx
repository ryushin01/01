"use client";

/**
 * 행성 지도(three.js): 화성 같은 땅 위를 끌어 움직이고 확대하며 착륙 지점을 고른다. 1.20.0까지 스토어에 있던 것이다.
 * 3D는 배경이고, 지점 표식은 그 위에 겹쳐 놓은 진짜 <button>이다. 프레임마다 3D 좌표를 화면 좌표로 바꿔 버튼을 옮긴다.
 */
import { Box, Button, Heading, IconButton, Stack, Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { type KeyboardEvent, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { LuLocateFixed, LuMinus, LuPlus } from "react-icons/lu";
import * as THREE from "three";
import { hasFastGraphics, supportsWebGL, useReducedMotion } from "@/shared/lib";
import { createStarfield, disposeStage, fitToCanvas, toCanvasPoint } from "@/shared/lib/three";
import { type Crater, createTerrain, heightAt } from "../lib/terrain";

/** 착륙 지점 하나: 지형 위의 x·z 좌표와 표식에 적을 이름 */
export interface MapSite {
  id: string;
  name: string;
  x: number;
  z: number;
}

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
 * 고른 지점은 부모가 들고 있다. 지점 표식은 실제 <button>이라 Tab으로 고를 수 있다.
 * 방향키로 움직이고 +/-로 확대·축소할 수 있다(끌기를 못 쓰는 사용자를 위한 같은 기능).
 */
export function PlanetMap({
  title,
  help,
  sites,
  selected,
  onSelect,
}: {
  title: string;
  help: string;
  sites: readonly MapSite[];
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const t = useTranslations("admin.map");
  const titleId = useId();
  const helpId = useId();
  const reducedMotion = useReducedMotion();
  // canvasRef: 3D 캔버스, markerRefs: 지점별 표식 버튼(그리기 루프가 직접 옮긴다)
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRefs = useRef(new Map<string, HTMLButtonElement>());
  // viewRef: 지금 카메라가 보는 자리, targetRef: 가려는 자리. 프레임마다 view가 target으로 조금씩 다가간다(부드러운 이동).
  // 60분의 1초마다 바뀌는 값이라 state에 두면 그때마다 화면 전체를 다시 그리게 된다. 그래서 ref에 둔다.
  const viewRef = useRef<View>({ ...HOME });
  const targetRef = useRef<View>({ ...HOME });
  const [webgl, setWebgl] = useState(true);
  // 그리기 루프는 처음 한 번만 만들지만 "지금 고른 지점"은 최신 값을 읽어야 한다.
  // useEffectEvent로 만든 함수는 이펙트를 다시 돌리지 않고도 언제나 최신 렌더의 값을 읽는다.
  const currentSites = useEffectEvent(() => sites);
  const currentSite = useEffectEvent(() => sites.find((site) => site.id === selected));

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

  /** 지점을 고르면 카메라를 그 가까이로 보낸다. 고른 지점을 다시 누르면 전체로 돌아간다. */
  const select = (site: MapSite) => {
    if (site.id === selected) {
      onSelect(null);
      flyTo(HOME);
      return;
    }
    onSelect(site.id);
    flyTo({ x: site.x, z: site.z + 2, distance: 17 });
  };

  // 장면을 만들고 그리기·조작을 시작한다(마운트할 때 한 번).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // 그래픽 장치가 없으면 3D 없이 그러데이션 배경 위에 표식 버튼만 놓는다.
    if (!supportsWebGL() || !hasFastGraphics()) {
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
      ellipse.visible = current !== undefined;
      if (current)
        ellipse.position.set(current.x, heightAt(current.x, current.z, CRATERS) + 0.15, current.z);
      // 표식 버튼을 3D 지점의 화면 좌표로 옮긴다. 화면 밖이거나 카메라 뒤면 숨긴다(visibility: hidden이면 Tab으로도 가지 않는다).
      for (const site of currentSites()) {
        const marker = markerRefs.current.get(site.id);
        if (!marker) continue;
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
    // 리스너를 신호 하나에 묶어 두면 떠날 때 abort() 한 번으로 모두 뗀다(짝을 빠뜨릴 일이 없다).
    const listeners = new AbortController();
    const { signal } = listeners;
    canvas.addEventListener("pointerdown", onDown, { signal });
    canvas.addEventListener("pointermove", onMove, { signal });
    canvas.addEventListener("pointerup", onUp, { signal });
    canvas.addEventListener("pointercancel", onUp, { signal });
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

  return (
    <Stack as="section" aria-labelledby={titleId} gap="3">
      <Heading as="h2" id={titleId} size="xl" fontWeight="500">
        {title}
      </Heading>
      <Text color="fg.muted" id={helpId}>
        {help}
      </Text>
      {/* role="region" + 이름 + 설명: 키보드로 초점을 줄 수 있는 지도 영역임을 알리고, 조작법을 읽어 준다. */}
      <Box
        position="relative"
        h={{ base: "20rem", md: "26rem" }}
        rounded="xl"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border"
        role="region"
        aria-label={title}
        aria-describedby={helpId}
        tabIndex={0}
        onKeyDown={onKeyDown}
        bg={webgl ? "#060508" : "radial-gradient(circle at 40% 40%, #8a4020, #2a1008 70%)"}
      >
        {webgl ? (
          <Box
            position="absolute"
            inset="0"
            aria-hidden="true"
            cursor="grab"
            touchAction="pan-y"
            _active={{ cursor: "grabbing" }}
          >
            <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
          </Box>
        ) : null}
        {/* 착륙 지점 표식. 그래픽 장치가 있으면 그리기 루프가 옮기고, 없으면 지점의 좌표 비율대로 놓는다. */}
        {sites.map((site) => (
          <Button
            key={site.id}
            ref={(element: HTMLButtonElement | null) => {
              if (element) markerRefs.current.set(site.id, element);
              else markerRefs.current.delete(site.id);
            }}
            position="absolute"
            top={webgl ? "0" : `${50 + (site.z / BOUND) * 60}%`}
            left={webgl ? "0" : `${44 + (site.x / BOUND) * 56}%`}
            size="sm"
            rounded="full"
            bg={selected === site.id ? "accent.solid" : "rgba(10,10,14,0.86)"}
            color={selected === site.id ? "accent.contrast" : "fg"}
            borderWidth="1px"
            borderColor={selected === site.id ? "accent.solid" : "whiteAlpha.700"}
            fontWeight="700"
            marginLeft="-3"
            marginTop="-4"
            aria-pressed={selected === site.id}
            onClick={() => select(site)}
            _hover={{ bg: "accent.solid", color: "accent.contrast" }}
          >
            <Box as="span" w="2" h="2" rounded="full" bg="currentColor" aria-hidden="true" />
            {site.name}
          </Button>
        ))}
        {webgl ? (
          <Stack position="absolute" right="3" bottom="3" gap="2">
            {[
              { label: t("zoomIn"), icon: LuPlus, act: () => zoom(0.8) },
              { label: t("zoomOut"), icon: LuMinus, act: () => zoom(1.25) },
              {
                label: t("resetView"),
                icon: LuLocateFixed,
                act: () => {
                  onSelect(null);
                  flyTo(HOME);
                },
              },
            ].map(({ label, icon: Icon, act }) => (
              <IconButton
                key={label}
                aria-label={label}
                size="sm"
                rounded="full"
                bg="rgba(10,10,14,0.86)"
                color="fg"
                borderWidth="1px"
                borderColor="whiteAlpha.600"
                onClick={act}
              >
                <Icon aria-hidden="true" />
              </IconButton>
            ))}
          </Stack>
        ) : null}
      </Box>
    </Stack>
  );
}
