"use client";

import { Box } from "@chakra-ui/react";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { supportsWebGL, useReducedMotion } from "@/shared/lib";
import { createPlanetMaterial, createStarfield, PLANET_LOOKS } from "@/shared/lib/three";

/** 오른쪽의 큰 행성 01과 궤도선·위성(windowtomars 첫 화면의 화성 자리) */
export function HeroPlanet({ labels }: { labels: Array<{ title: string; detail: string }> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !supportsWebGL()) return;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    camera.position.set(0, 0.6, 6.2);
    camera.lookAt(0, 0, 0);

    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 128, 96),
      createPlanetMaterial(PLANET_LOOKS.home),
    );
    planet.rotation.z = 0.35;
    scene.add(planet);
    scene.add(createStarfield(900, 60, 7));

    // 기울어진 궤도선 세 개와 위성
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

    const resize = () => {
      const { clientWidth, clientHeight } = canvas;
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / Math.max(clientHeight, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    let frame = 0;
    const start = performance.now();
    const projected = new THREE.Vector3();
    const draw = (now: number) => {
      const time = reducedMotion ? 0 : (now - start) / 1000;
      planet.rotation.y = time * 0.05;
      orbits.forEach((orbit, index) => {
        const point = orbit.curve.getPoint(
          (((time * orbit.speed + orbit.phase / (Math.PI * 2)) % 1) + 1) % 1,
        );
        const satellite = satellites[index];
        if (!satellite) return;
        satellite.position.set(point.x, point.y, 0);
        const label = labelRefs.current[index];
        if (label) {
          satellite.getWorldPosition(projected);
          projected.project(camera);
          const x = ((projected.x + 1) / 2) * canvas.clientWidth;
          const y = ((1 - projected.y) / 2) * canvas.clientHeight;
          label.style.transform = `translate(${x + 10}px, ${y - 8}px)`;
          label.style.opacity = projected.z < 1 ? "1" : "0";
        }
      });
      renderer.render(scene, camera);
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      renderer.dispose();
    };
  }, [reducedMotion]);

  return (
    <Box position="absolute" inset="0" aria-hidden="true">
      <Box asChild w="full" h="full" display="block">
        <canvas ref={canvasRef} />
      </Box>
      {labels.map((label, index) => (
        <Box
          key={label.title}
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
