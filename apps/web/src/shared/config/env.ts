import { z } from "zod";

/** 브라우저에도 나가는 공개 설정. 비밀값을 여기에 두지 않는다. */
const publicSchema = z.object({
  /** "1"이면 데모 모드: 메모리 PGlite + 시드, 데모 입장 버튼, 데모 안내 */
  NEXT_PUBLIC_DEMO: z.enum(["0", "1"]).optional(),
  /** Socket.IO 서버 주소(예: http://localhost:4001). 없으면 브라우저 안 상담 봇을 쓴다. */
  NEXT_PUBLIC_REALTIME_URL: z.url().optional(),
  /** MQTT over WebSocket 주소(예: ws://localhost:4002). 없으면 MQTT 경로를 끈다. */
  NEXT_PUBLIC_MQTT_URL: z.url().optional(),
});

// Next.js는 NEXT_PUBLIC_* 값을 빌드 때 글자 그대로 바꿔 넣으므로 하나씩 적는다.
const parsed = publicSchema.safeParse({
  NEXT_PUBLIC_DEMO: process.env.NEXT_PUBLIC_DEMO || undefined,
  NEXT_PUBLIC_REALTIME_URL: process.env.NEXT_PUBLIC_REALTIME_URL || undefined,
  NEXT_PUBLIC_MQTT_URL: process.env.NEXT_PUBLIC_MQTT_URL || undefined,
});

const publicEnv = parsed.success ? parsed.data : {};

export const isDemo = publicEnv.NEXT_PUBLIC_DEMO === "1";
export const realtimeUrl = publicEnv.NEXT_PUBLIC_REALTIME_URL ?? null;
export const mqttUrl = publicEnv.NEXT_PUBLIC_MQTT_URL ?? null;

/** 데모 계정(데모 모드에서만 시드로 만들어지는 가상 계정) */
export const DEMO_ACCOUNTS = {
  customer: { email: "demo@zero-one.shop", password: "demo-01-shop", name: "데모 손님" },
  admin: { email: "admin@zero-one.shop", password: "demo-01-admin", name: "데모 관리자" },
} as const;
