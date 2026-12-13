"use client";

/**
 * 이벤트 화면의 행성 지도(Astral Frontier 연출).
 * 3D(three.js 캔버스)는 장식이고, 실제로 누르는 것은 그 위에 겹쳐 놓은 HTML 링크다.
 * 프레임마다 3D 행성의 화면 좌표를 계산해 링크를 그 자리로 옮긴다. 그래서 Tab·스크린 리더로도 행성을 고를 수 있다.
 */
import { Box, Flex, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import Image from "next/image";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { CATEGORIES, type Category, productImagePath } from "@/entities/product";
import { supportsWebGL, useReducedMotion } from "@/shared/lib";
import {
  attachModel,
  createPlanetMaterial,
  createStarfield,
  disposeStage,
  fitToCanvas,
  type ModelFiles,
  PLANET_LOOKS,
  toCanvasPoint,
} from "@/shared/lib/three";

/**
 * 행성 하나의 요약(서버가 계산해 넘긴다): 카테고리, 할인 상품 수, 최대 할인율, 카드에 보일 상품 그림
 */
export interface PlanetSummary {
  category: Category;
  dealCount: number;
  maxDiscount: number;
  coverSlug: string;
}

// 지도 단계에서 행성이 놓일 자리(x, y)와 크기(r). three.js의 길이 단위다.
const LAYOUT: Record<Category, { x: number; y: number; r: number }> = {
  sunglasses: { x: -5.6, y: 1.5, r: 0.7 },
  rings: { x: 0.8, y: 2.1, r: 0.55 },
  ties: { x: 4.2, y: -0.4, r: 0.6 },
  suits: { x: -2.2, y: -2.9, r: 0.8 },
  bracelets: { x: 6.0, y: -3.2, r: 0.6 },
  necklaces: { x: -6.3, y: -3.0, r: 0.5 },
};
// 점선 궤도가 모이는 꼭짓점(지도 위쪽 가운데)
const APEX = new THREE.Vector3(0, 5.4, 0);

// 색·글꼴은 Astral Frontier 레퍼런스에서 읽은 값을 그대로 옮겼다(사용자 지시로 이 화면만 글자 대비 검사를 뺐다).
const FONT = "var(--font-oxanium), var(--font-goorm), ui-monospace, monospace";
const TEXT = "#8f7e77"; // rgb(143,126,119): 본문·선·조준선
const TEXT_STRONG = "#a8948b"; // rgb(168,148,139): 큰 제목 바탕색
const GREEN = "#4f8735"; // rgb(79,135,53): 수치·초록 행성
const LIGHT = "#82726d"; // rgb(130,114,109): 위·아래 번지는 빛(blur 100px, screen)
const LINE = "rgba(143, 126, 119, 0.2)";
// 행성마다 레퍼런스의 강조색 네 가지(청록·붉은·금빛·초록)를 돌려 쓴다.
const ACCENT: Record<Category, string> = {
  sunglasses: "#83c0ae",
  suits: "#b24f42",
  ties: "#e2aa43",
  bracelets: "#4f8735",
  rings: "#83c0ae",
  necklaces: "#e2aa43",
};
// 거친 질감: 그림 파일 대신 SVG 필터(feTurbulence = 잡음)를 data URL로 넣었다. 네트워크 요청이 없다.
const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.6  0 0 0 0 0.55  0 0 0 0 0.5  0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

// HUD 글자 공통 스타일(작은 대문자, 넓은 자간)
const hudText = {
  fontFamily: FONT,
  fontSize: "xs",
  letterSpacing: "0.22em",
  textTransform: "uppercase",
} as const;

/**
 * 행성마다 다른 조준선 네 가지(삼각형·점선 원·마름모·눈금). 순번을 4로 나눈 나머지로 고른다.
 * SVG의 viewBox가 -60~60이라 (0, 0)이 한가운데다.
 */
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

/**
 * 작은 글자 양쪽의 점선·원·세로 막대 장식. flip이면 좌우를 뒤집어 반대쪽에 쓴다.
 */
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
 * 이벤트 행성 지도.
 * 첫 화면(어느 행성이 당신을 부르나요?)에서 스크롤을 내리면 카메라가 물러나며 지도가 열리고,
 * 그때부터 행성에 마우스를 올리거나 초점을 주면 정보 카드가 뜨고, 누르면 그 카테고리의 할인 목록으로 간다.
 */
/**
 * planets: 카테고리별 할인 요약
 * models: 교체용 glTF 모델 목록(event-home, event-<카테고리>). 없는 자리는 절차적 행성을 그린다.
 */
export function EventPlanets({
  planets,
  models = {},
}: {
  planets: PlanetSummary[];
  models?: ModelFiles;
}) {
  const t = useTranslations("event");
  const tc = useTranslations("categories");
  const reducedMotion = useReducedMotion();
  // sectionRef: 스크롤 구간 전체(220vh), stageRef: 화면에 붙어 있는 무대(100dvh), canvasRef: 3D 캔버스
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 카테고리별 링크와 정보 카드 요소. 그리기 루프가 React를 거치지 않고 직접 위치를 옮기려고 모아 둔다.
  const buttonRefs = useRef<Partial<Record<Category, HTMLAnchorElement | null>>>({});
  const tipRefs = useRef<Partial<Record<Category, HTMLSpanElement | null>>>({});
  // progress: 스크롤 진행도(0~1), hovered: 마우스·초점이 올라간 행성, webgl: 3D를 그릴 수 있는지
  const [progress, setProgress] = useState(0);
  const [hovered, setHovered] = useState<Category | null>(null);
  const [webgl, setWebgl] = useState(true);
  // 동작 줄이기이거나 WebGL이 없으면 처음부터 지도가 다 열린 상태(1)로 본다.
  const effectiveProgress = reducedMotion || !webgl ? 1 : progress;
  // 진행도 65%가 넘어야 행성을 고를 수 있다(그 전에는 행성이 아직 작다).
  const mapReady = effectiveProgress > 0.65;

  // 스크롤 진행도를 잰다: 구간의 맨 위가 화면 위에 닿을 때 0, 구간이 끝날 때 1.
  // passive: true는 "이 리스너가 스크롤을 막지 않는다"는 약속이라 브라우저가 스크롤을 기다리지 않는다.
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

  // 그리기 루프(아래 이펙트가 처음 한 번만 만든다)가 프레임마다 최신 진행도와 올려 둔 행성을 읽는 창구.
  // useEffectEvent로 만든 함수는 언제 불러도 "가장 최근 렌더"의 값을 읽는다. 그래서 이펙트를 다시 돌리지 않아도 된다.
  // (예전에는 렌더 중에 ref에 값을 베껴 뒀는데, 렌더 중에 ref를 바꾸는 것은 React 규칙에 어긋난다.)
  const readFrame = useEffectEvent(() => ({ progress: effectiveProgress, hovered }));
  // 모델 목록도 같은 방식으로 읽는다(목록 때문에 장면을 다시 만들지 않는다).
  const readModels = useEffectEvent(() => models);

  // 3D 장면을 만들고 그리기 루프를 시작한다. 의존성이 비어 있어 마운트할 때 한 번만 돈다.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // WebGL이 없으면 3D를 포기하고 정적인 배경 + 목록으로 대신한다.
    if (!supportsWebGL()) {
      setWebgl(false);
      return;
    }
    // alpha: true — 캔버스 바탕을 투명하게 해 뒤의 CSS 배경이 비친다. 픽셀 비율은 2까지만(고해상도 화면에서 지나치게 무거워지지 않게).
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    // 시야각 40도, 화면비는 fitToCanvas가 맞춘다.
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
    scene.add(createStarfield(1400, 90, 11));

    // 첫 화면 아래쪽의 큰 원반 행성(스크롤하면 아래로 빠진다)과 그 둘레의 가는 고리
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
    // 교체용 모델 붙이기(행성의 회전·크기·위치 움직임을 그대로 따른다). 화면을 떠날 때 모두 멈춘다.
    const modelFiles = readModels();
    const attached = [
      attachModel({ target: home, scene, url: modelFiles["event-home"], radius: 3.4 }),
    ];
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

    // 카테고리 행성 여섯 개와, 꼭짓점에서 각 행성으로 내려오는 점선 궤도
    const materials = new Map<Category, THREE.ShaderMaterial>();
    const meshes = new Map<Category, THREE.Mesh>();
    const lines: THREE.Line[] = [];
    // 행성: 구(SphereGeometry) + 절차적 행성 재질
    for (const category of CATEGORIES) {
      const layout = LAYOUT[category];
      const material = createPlanetMaterial(PLANET_LOOKS[category]);
      materials.set(category, material);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(layout.r, 64, 48), material);
      mesh.position.set(layout.x, layout.y, 0);
      scene.add(mesh);
      meshes.set(category, mesh);
      attached.push(
        attachModel({
          target: mesh,
          scene,
          url: modelFiles[`event-${category}`],
          radius: layout.r,
        }),
      );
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
    // 꼭짓점 위로 곧게 올라가는 선
    const trunk = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([APEX, new THREE.Vector3(0, 9, 0)]),
      new THREE.LineBasicMaterial({ color: "#8f7e77", transparent: true, opacity: 0 }),
    );
    scene.add(trunk);
    // 배경의 큰 동심 궤도 원 셋(처음에는 투명, 지도가 열리면 나타난다)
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

    // 좁은 화면에서도 행성이 모두 들어오게 카메라를 물릴 배율(화면비 1.6보다 좁을수록 커진다)
    let fit = 1;
    const stopFitting = fitToCanvas(renderer, camera, canvas, (aspect) => {
      fit = aspect < 1.6 ? 1.6 / aspect : 1;
    });

    // 그리기 루프: requestAnimationFrame이 화면 주사율에 맞춰 프레임마다 draw를 부른다.
    let frame = 0;
    const start = performance.now();
    // 좌표 계산에 돌려 쓰는 벡터(프레임마다 새로 만들지 않는다)
    const projected = new THREE.Vector3();
    const draw = (now: number) => {
      const { progress: p, hovered: active } = readFrame();
      const time = (now - start) / 1000;
      // smoothstep: 진행도를 부드럽게(처음과 끝은 천천히) 바꾼다.
      const eased = p * p * (3 - 2 * p);
      // 카메라가 원반 행성 앞(가까이·아래)에서 지도 전체가 보이는 자리(멀리·가운데)로 물러난다. lerp(a, b, t)는 a와 b 사이를 t만큼 섞는다.
      camera.position.set(
        0,
        THREE.MathUtils.lerp(-3.6, 0, eased),
        THREE.MathUtils.lerp(7.5, 14 * Math.min(fit, 1.9), eased),
      );
      camera.lookAt(0, THREE.MathUtils.lerp(-4.5, 0, eased), 0);
      // 진행도 35%~75% 사이에 궤도선·행성이 서서히 나타난다(reveal 0 → 1).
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
        // 마우스를 올린 행성은 대기가 밝아지고 살짝 커진다. 목표 값(0 또는 1)으로 프레임마다 12%씩 다가가 부드럽게 변한다.
        const highlight = material.uniforms.uHighlight;
        if (!highlight) continue;
        const current = typeof highlight.value === "number" ? highlight.value : 0;
        const next = current + ((active === category ? 1 : 0) - current) * 0.12;
        // 유니폼 객체는 그대로 두고 값만 바꾼다(프레임마다 새 객체를 만들면 쓰레기 수집이 잦아진다).
        highlight.value = next;
        mesh.scale.setScalar((0.2 + reveal * 0.8) * (1 + next * 0.12));
        // 3D 행성의 화면 좌표로 HTML 링크를 옮긴다(style을 직접 바꿔 React 렌더를 거치지 않는다).
        const button = buttonRefs.current[category];
        if (button) {
          const { x, y } = toCanvasPoint(mesh.getWorldPosition(projected), camera, canvas);
          button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        }
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    // 정리: 루프를 멈추고, 크기 지켜보기를 끊고, GPU 자원을 내린다.
    return () => {
      for (const model of attached) model.cancel();
      cancelAnimationFrame(frame);
      stopFitting();
      disposeStage(renderer, scene);
    };
  }, []);

  // 카드가 떠 있는 동안 Esc로 닫는다(마우스를 올려 둔 채로도 닫혀야 한다. WCAG 1.4.13).
  useEffect(() => {
    if (!hovered) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setHovered(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hovered]);

  // 카드가 지도 밖으로 나가지 않게 세로 위치를 맞춘다.
  // useLayoutEffect는 화면에 그려지기 "직전"에 돌아, 잘못된 자리에 잠깐 보였다가 옮겨지는 깜빡임이 없다.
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

  // 왼쪽 위 수치 패널이 보여 줄 행성: 올려 둔 행성, 없으면 첫 번째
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
    // 스크롤 구간. 3D 연출이 있을 때만 220vh로 길게 두고, 그 안의 무대를 sticky로 화면에 붙인다.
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

        {/* 3D 캔버스(장식이라 보조기기에는 숨긴다) */}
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

        {/* 위쪽 HUD: 왼쪽에 지금 행성의 수치, 오른쪽에 큰 번호(02 / 06) */}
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
            // 지도가 열리기 전에는 수치 패널을 보조기기에서도 숨긴다.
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
          {/* 3D 연출이 있을 때만 "스크롤" 안내를 보여 준다. */}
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
                  {/* 행성 링크. 지도 단계 전에는 누를 수 없게 하고, 마우스·초점에 따라 카드를 연다. */}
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
                    onMouseEnter={() => setHovered(planet.category)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(planet.category)}
                    onBlur={() => setHovered(null)}
                  >
                    <NextLink
                      href={`/event/${planet.category}`}
                      // ref 콜백: 요소가 붙으면 그리기 루프가 옮길 수 있게 적어 둔다.
                      ref={(element: HTMLAnchorElement | null) => {
                        buttonRefs.current[planet.category] = element;
                      }}
                      // 링크의 이름은 "○○ 행성, 할인 상품 N개, 최대 M%"이고, 카드 내용은 aria-describedby로 이어 덧붙여 읽힌다.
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
