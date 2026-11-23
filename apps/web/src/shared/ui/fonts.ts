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
