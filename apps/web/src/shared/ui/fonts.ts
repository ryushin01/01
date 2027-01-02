/**
 * 글꼴. next/font/local은 저장소 안의 글꼴 파일을 빌드 때 최적화해서 내주고, CSS 변수(variable)로 쓸 수 있게 해 준다.
 * - 글꼴 파일이 모두 저장소 안에 있어 빌드·실행에 네트워크가 필요 없다(오프라인 요건, 외부 웹 폰트 금지).
 * - 영문 글꼴은 라틴 글자만 든 부분 집합이라, 한글은 글꼴 스택(font-family)의 다음 글꼴이 맡는다.
 * - display: "swap"은 글꼴이 오기 전에 시스템 글꼴로 먼저 보여 주고, 오면 바꾼다(글자가 안 보이는 시간을 없앤다).
 * - preload: false인 글꼴은 그 글꼴을 쓰는 화면에서만 내려받는다.
 */
import localFont from "next/font/local";

// 메인 영문·숫자: Chakra Petch(라틴 400·500·600·700, SIL OFL 1.1)
export const chakraPetch = localFont({
  src: [
    { path: "./font-files/ChakraPetch-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./font-files/ChakraPetch-latin-500.woff2", weight: "500", style: "normal" },
    { path: "./font-files/ChakraPetch-latin-600.woff2", weight: "600", style: "normal" },
    { path: "./font-files/ChakraPetch-latin-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-chakra",
  display: "swap",
  preload: false,
});

// 메인 한글: 구름 산스(SIL OFL 1.1)
export const goormSans = localFont({
  src: [
    { path: "./font-files/GoormSans-Regular.woff2", weight: "400", style: "normal" },
    { path: "./font-files/GoormSans-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-goorm",
  display: "swap",
  preload: false,
});

// 쇼핑몰·관리 영문·숫자: Albert Sans(가변 글꼴. 파일 하나에 굵기 100~900이 다 들어 있다, SIL OFL 1.1)
export const albertSans = localFont({
  src: "./font-files/AlbertSans-latin-var.woff2",
  weight: "100 900",
  variable: "--font-albert",
  display: "swap",
});

// 쇼핑몰·관리 한글: Wanted Sans(Wanted Lab, SIL OFL 1.1, 가변 400~1000).
// 한글 완성형과 소스에 쓰인 글자만 남긴 부분 집합이다(만드는 법: apps/web/scripts/fonts/build-wanted.py).
export const wantedSans = localFont({
  src: "./font-files/WantedSans-ko-var.woff2",
  weight: "400 1000",
  variable: "--font-wanted",
  display: "swap",
  preload: false,
});

// 이벤트 영문 제목: Cinzel(가변 400~900, 라틴, SIL OFL 1.1)
export const cinzel = localFont({
  src: "./font-files/Cinzel-latin-var.woff2",
  weight: "400 900",
  variable: "--font-cinzel",
  display: "swap",
  preload: false,
});

// 이벤트 본문 명조: Gowun Batang(400, 이벤트 글에 쓰는 글자만 담음, SIL OFL 1.1). 글을 바꾸면 글꼴도 다시 받는다.
export const gowunBatang = localFont({
  src: "./font-files/GowunBatang-event.woff2",
  weight: "400",
  variable: "--font-batang",
  display: "swap",
  preload: false,
});
