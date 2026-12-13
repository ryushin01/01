"use client";

import { Box } from "@chakra-ui/react";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { supportsWebGL, useReducedMotion } from "@/shared/lib";
import {
  attachModel,
  createPlanetMaterial,
  createStarfield,
  disposeStage,
  fitToCanvas,
  PLANET_LOOKS,
  toCanvasPoint,
} from "@/shared/lib/three";

/**
 * 쇼핑몰 첫 화면 오른쪽의 큰 행성 01과 궤도선·위성(three.js). 장식이라 보조기기에는 숨긴다.
 * labels: 위성 셋 옆에 따라다니는 이름표(HTML 요소를 3D 위치에 맞춰 옮긴다)
 * modelUrl: 교체용 glTF 모델 주소(public/3d/shop-planet.*). 없거나 망가지면 절차적 행성을 그린다.
 */
export function HeroPlanet({
  labels,
  modelUrl,
}: {
  labels: Array<{ title: string; detail: string }>;
  modelUrl?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const reducedMotion = useReducedMotion();

  // 장면을 만들고 그린다. reducedMotion이 바뀌면 다시 만든다.
  useEffect(() => {
    const canvas = canvasRef.current;
    // WebGL이 없으면 아무것도 그리지 않는다(뒤의 CSS 배경과 왼쪽 패널만 보인다).
    if (!canvas || !supportsWebGL()) return;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    // 시야각 32도의 카메라를 행성 앞 8.2만큼 떨어진 자리에 둔다.
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    camera.position.set(0, 0.3, 8.2);
    camera.lookAt(0, 0, 0);

    // 행성: 구 + 절차적 재질. z축으로 살짝 기울인다.
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 128, 96),
      createPlanetMaterial(PLANET_LOOKS.home),
    );
    planet.rotation.z = 0.35;
    scene.add(planet);
    // 교체용 모델이 있으면 행성 자리에 붙인다(행성의 기울기·자전을 그대로 따른다).
    const model = attachModel({ target: planet, scene, url: modelUrl, radius: 1.6 });
    scene.add(createStarfield(900, 60, 7));

    // 기울어진 궤도선 셋과 그 위를 도는 위성. 궤도마다 그룹을 만들어 그룹째 기울인다(선과 위성이 함께 기운다).
    const orbits: Array<{
      curve: THREE.EllipseCurve;
      group: THREE.Group;
      speed: number;
      phase: number;
    }> = [];
    const orbitSpecs = [
      { rx: 2.15, ry: 2.05, tiltX: 1.25, tiltZ: 0.2, speed: 0.12, phase: 0.4 },
      { rx: 2.4, ry: 2.3, tiltX: 1.45, tiltZ: -0.35, speed: 0.08, phase: 2.2 },
      { rx: 2.05, ry: 1.95, tiltX: 0.4, tiltZ: 1.1, speed: 0.1, phase: 4.1 },
    ];
    const satellites: THREE.Mesh[] = [];
    for (const spec of orbitSpecs) {
      const group = new THREE.Group();
      group.rotation.set(spec.tiltX, 0, spec.tiltZ);
      const curve = new THREE.EllipseCurve(0, 0, spec.rx, spec.ry, 0, Math.PI * 2, false, 0);
      const points = curve.getPoints(160).map((point) => new THREE.Vector3(point.x, point.y, 0));
      const line = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: "#f2ece2", transparent: true, opacity: 0.45 }),
      );
      group.add(line);
      const satellite = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 12, 12),
        new THREE.MeshBasicMaterial({ color: "#c9d6ff" }),
      );
      group.add(satellite);
      satellites.push(satellite);
      scene.add(group);
      orbits.push({ curve, group, speed: spec.speed, phase: spec.phase });
    }

    // 캔버스 크기에 렌더러·카메라를 맞춘다(공용 도우미).
    const stopFitting = fitToCanvas(renderer, camera, canvas);

    let frame = 0;
    const start = performance.now();
    const projected = new THREE.Vector3();
    const draw = (now: number) => {
      // 동작 줄이기에서는 시간을 0으로 고정해 한 장면만 그린다.
      const time = reducedMotion ? 0 : (now - start) / 1000;
      planet.rotation.y = time * 0.05;
      // 위성을 궤도 위의 지금 위치로 옮긴다. `% 1`을 두 번 써서 음수가 나와도 0~1 사이로 맞춘다.
      orbits.forEach((orbit, index) => {
        const point = orbit.curve.getPoint(
          (((time * orbit.speed + orbit.phase / (Math.PI * 2)) % 1) + 1) % 1,
        );
        const satellite = satellites[index];
        if (!satellite) return;
        satellite.position.set(point.x, point.y, 0);
        const label = labelRefs.current[index];
        if (label) {
          // 위성의 화면 좌표로 이름표를 옮긴다. 행성 뒤로 넘어가면(inFront가 false) 숨긴다.
          const { x, y, inFront } = toCanvasPoint(
            satellite.getWorldPosition(projected),
            camera,
            canvas,
          );
          label.style.transform = `translate(${x + 10}px, ${y - 8}px)`;
          label.style.opacity = inFront ? "1" : "0";
        }
      });
      renderer.render(scene, camera);
      // 동작 줄이기에서는 다음 프레임을 예약하지 않는다(한 번만 그린다).
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    // 동작 줄이기에서는 한 장면만 그리므로, 모델이 늦게 도착하면 한 번 더 그린다.
    let alive = true;
    if (reducedMotion) void model.ready.then(() => alive && renderer.render(scene, camera));
    return () => {
      alive = false;
      model.cancel();
      cancelAnimationFrame(frame);
      stopFitting();
      disposeStage(renderer, scene);
    };
  }, [reducedMotion, modelUrl]);

  return (
    <Box position="absolute" inset="0" aria-hidden="true">
      <Box asChild w="full" h="full" display="block">
        {/* asChild로 Box의 크기 스타일을 <canvas>에 입힌다. */}
        <canvas ref={canvasRef} />
      </Box>
      {labels.map((label, index) => (
        <Box
          key={label.title}
          // ref 콜백: 이름표 요소를 순번대로 모아 두어 그리기 루프가 직접 옮긴다.
          ref={(element: HTMLDivElement | null) => {
            labelRefs.current[index] = element;
          }}
          position="absolute"
          top="0"
          left="0"
          fontSize="xs"
          lineHeight="1.3"
          color="#f2ece2"
          pointerEvents="none"
          whiteSpace="nowrap"
        >
          <Box fontWeight="800" color="#c9d6ff" letterSpacing="0.08em">
            {label.title}
          </Box>
          <Box color="#c8bfb1">{label.detail}</Box>
        </Box>
      ))}
    </Box>
  );
}
