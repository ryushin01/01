/**
 * 브라우저에도 나가는 공개 환경 변수(NEXT_PUBLIC_*)를 읽어 검사한다.
 * 이름이 NEXT_PUBLIC_으로 시작하는 값은 빌드할 때 자바스크립트 안에 글자 그대로 박혀 누구나 볼 수 있다.
 * 그래서 비밀값(키·비밀번호)은 절대 이 접두사로 두지 않는다. 서버 전용 값은 server-env.ts에 있다.
 */
import * as z from "zod/mini";

const publicSchema = z.object({
  // 데모 모드. 비워 두면 켜진다(.env 없이 받아서 실행해도 모든 화면이 시드와 함께 뜨게). "0"일 때만 끈다.
  // 켜지면: 서버 없는 정적 내보내기, 브라우저 데모 DB + 시드, 데모 입장 버튼, 데모 안내.
  NEXT_PUBLIC_DEMO: z.optional(z.enum(["0", "1"])),
  // Socket.IO 서버 주소(예: http://localhost:4001). 없으면 브라우저 안 상담 봇을 쓴다.
  NEXT_PUBLIC_REALTIME_URL: z.optional(z.url()),
  // MQTT over WebSocket 주소(예: ws://localhost:4002). 없으면 MQTT 경로를 끈다.
  NEXT_PUBLIC_MQTT_URL: z.optional(z.url()),
});

// Next.js는 `process.env.NEXT_PUBLIC_X`라고 "글자 그대로" 쓴 곳만 빌드 때 값으로 바꿔 준다.
// `process.env[이름]`처럼 돌려 쓰면 바뀌지 않으므로 하나씩 적는다. 빈 글자("")는 "없음"으로 본다(|| undefined).
const parsed = publicSchema.safeParse({
  NEXT_PUBLIC_DEMO: process.env.NEXT_PUBLIC_DEMO || undefined,
  NEXT_PUBLIC_REALTIME_URL: process.env.NEXT_PUBLIC_REALTIME_URL || undefined,
  NEXT_PUBLIC_MQTT_URL: process.env.NEXT_PUBLIC_MQTT_URL || undefined,
});

// 값이 틀려도(예: 주소 형식 오류) 화면이 죽지 않게 빈 설정으로 넘어간다.
const publicEnv = parsed.success ? parsed.data : {};

// 이 빌드가 데모인지. 여러 화면이 `isDemo ? 데모용 : 서버용`으로 갈라 쓴다.
export const isDemo = isDemoFlag(publicEnv.NEXT_PUBLIC_DEMO);

/**
 * 데모 플래그 해석: "0"일 때만 끄고, 비었거나 "1"이면 켠다. next.config.ts도 같은 규칙을 쓴다.
 */
export function isDemoFlag(value: "0" | "1" | undefined): boolean {
  return value !== "0";
}
// 실시간 상담 서버 주소 둘. 없으면 null(undefined 대신 null로 통일해 "없음"을 분명히 한다).
export const realtimeUrl = publicEnv.NEXT_PUBLIC_REALTIME_URL ?? null;
export const mqttUrl = publicEnv.NEXT_PUBLIC_MQTT_URL ?? null;

// 데모 계정(공개 데모의 브라우저 데모 DB에 시드로 들어가는 가상 계정). 비밀번호가 코드에 공개돼 있으므로 데모에서만 쓴다.
export const DEMO_ACCOUNTS = {
  customer: { email: "demo@zero-one.shop", password: "demo-01-shop", name: "데모 손님" },
  admin: { email: "admin@zero-one.shop", password: "demo-01-admin", name: "데모 관리자" },
} as const;
