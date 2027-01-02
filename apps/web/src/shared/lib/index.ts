/**
 * shared/lib의 공개 API: 어느 화면에서나 쓰는 작은 도구(훅·시간·WebGL 확인). three.js 도우미는 `@/shared/lib/three`로 따로 가져온다
 * (three.js는 크기가 커서, 3D를 쓰지 않는 화면의 번들에 딸려 들어가지 않게 입구를 나눴다).
 */
export { seoulTime } from "./seoul-time";
export { useMediaQuery } from "./use-media-query";
export { useReducedMotion } from "./use-reduced-motion";
export { hasFastGraphics, supportsWebGL } from "./webgl";
