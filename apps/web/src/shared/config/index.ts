/**
 * shared/config의 공개 API(브라우저에서도 써도 되는 것만). 서버 전용은 index.server.ts로 따로 낸다.
 */
export { DEMO_ACCOUNTS, isDemo, mqttUrl, realtimeUrl } from "./env";
export { INTRO_REGIONS, type IntroRegion, introRegion } from "./intro-region";
export { pagesHeadersFile, securityHeaders } from "./security-headers";
