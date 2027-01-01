/**
 * 인트로에서 내려가는 지역. 지역을 바꾸려면 지도 자료(public/intro/*.bin)를 더하고 여기만 고친다.
 */
export interface IntroRegion {
  // 화면에 보일 이름의 번역 키(messages의 intro.regions)
  id: "gwanghwamun";
  // 건물·길·물·땅 높이를 담은 지도 자료
  map: string;
  // 지도 위 매장 건물의 자리(m), 크기, 도는 각
  site: { x: number; z: number; scale: number; turn: number };
}

export const INTRO_REGION: IntroRegion = {
  id: "gwanghwamun",
  map: "/intro/gwanghwamun.bin",
  site: { x: 128, z: 165, scale: 2.66, turn: 0 },
};
