import localFont from "next/font/local";

// 글꼴 파일은 모두 저장소 안에 두어 빌드·실행에 네트워크가 필요 없다.
// 영문 글꼴은 라틴 부분 집합이라 한글은 글꼴 스택의 다음 글꼴(한글)이 맡는다.

/** 쇼핑몰·인트로·메인 영문·숫자: Chakra Petch(라틴 400·500·600·700, SIL OFL 1.1) */
export const chakraPetch = localFont({
  src: [
    { path: "./font-files/ChakraPetch-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./font-files/ChakraPetch-latin-500.woff2", weight: "500", style: "normal" },
    { path: "./font-files/ChakraPetch-latin-600.woff2", weight: "600", style: "normal" },
    { path: "./font-files/ChakraPetch-latin-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-chakra",
  display: "swap",
});

/** 쇼핑몰·인트로·메인 한글: 구름 산스(SIL OFL 1.1) */
export const goormSans = localFont({
  src: [
    { path: "./font-files/GoormSans-Regular.woff2", weight: "400", style: "normal" },
    { path: "./font-files/GoormSans-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-goorm",
  display: "swap",
  preload: false,
});

/** 관리(/admin) 영문·숫자: Albert Sans(가변 100–900, 라틴, SIL OFL 1.1) */
export const albertSans = localFont({
  src: "./font-files/AlbertSans-latin-var.woff2",
  weight: "100 900",
  variable: "--font-albert",
  display: "swap",
  preload: false,
});

/**
 * 관리(/admin) 한글: 엘리스 디지털배움체(SIL OFL 1.1). 고른 KoddiUD 온고딕은 눈누 라이선스에
 * 복제·배포 금지가 있어 적용을 보류하고 기존 한글 글꼴을 관리 화면에 그대로 둔다.
 */
export const eliceAdmin = localFont({
  src: [
    { path: "./font-files/EliceDigitalBaeum_Regular.woff2", weight: "400", style: "normal" },
    { path: "./font-files/EliceDigitalBaeum_Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-elice-admin",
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
