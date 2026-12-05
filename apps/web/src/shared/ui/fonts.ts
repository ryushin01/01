import localFont from "next/font/local";

// 글꼴 파일은 모두 저장소 안에 두어 빌드·실행에 네트워크가 필요 없다.

/** 영문·숫자: Maven Pro(가변 400–900, 라틴, SIL OFL 1.1) */
export const mavenPro = localFont({
  src: "./font-files/MavenPro-latin-var.woff2",
  weight: "400 900",
  variable: "--font-maven",
  display: "swap",
});

/** 한글: 엘리스 디지털배움체(SIL OFL 1.1) */
export const elice = localFont({
  src: [
    { path: "./font-files/EliceDigitalBaeum_Regular.woff2", weight: "400", style: "normal" },
    { path: "./font-files/EliceDigitalBaeum_Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-elice",
  display: "swap",
  preload: false,
});

/** 이벤트 행성 지도의 HUD 글자: Oxanium(가변 200–800, 라틴, SIL OFL 1.1) */
export const oxanium = localFont({
  src: "./font-files/Oxanium-latin-var.woff2",
  weight: "200 800",
  variable: "--font-oxanium",
  display: "swap",
  preload: false,
});

/** 메인 화면 제목·본문: Space Grotesk(가변 400–700, 기본 라틴 글자만 남긴 부분 집합, SIL OFL 1.1) */
export const spaceGrotesk = localFont({
  src: "./font-files/SpaceGrotesk-latin-var.woff2",
  weight: "400 700",
  variable: "--font-space-grotesk",
  display: "swap",
  preload: false,
});

/** 메인 화면 보조 글자: Inter(가변 400–600, 기본 라틴 글자만 남긴 부분 집합, SIL OFL 1.1) */
export const inter = localFont({
  src: "./font-files/Inter-latin-var.woff2",
  weight: "400 600",
  variable: "--font-inter",
  display: "swap",
  preload: false,
});
