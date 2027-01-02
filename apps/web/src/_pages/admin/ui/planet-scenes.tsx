"use client";

/**
 * 행성 그림 둘은 three.js가 커서, 관리 화면을 먼저 그린 뒤 따로 받는다.
 */
import { Box } from "@chakra-ui/react";
import dynamic from "next/dynamic";

export const HeroPlanet = dynamic(() => import("./hero-planet").then((m) => m.HeroPlanet), {
  ssr: false,
});

export const PlanetMap = dynamic(() => import("./planet-map").then((m) => m.PlanetMap), {
  ssr: false,
  // 받는 동안 아래 표가 밀리지 않게 지도만큼 자리를 비워 둔다.
  loading: () => <Box h={{ base: "26rem", md: "32rem" }} />,
});
