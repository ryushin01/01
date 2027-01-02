/**
 * 인트로에서 내려갈 수 있는 지역. 지역을 늘리려면 지도 자료(public/intro/*.bin)를 더하고 여기에 한 줄을 적는다.
 * 어느 지역을 쓸지는 관리 화면(`/admin/region`)에서 고른다.
 */
export interface IntroRegion {
  // 화면에 보일 이름의 번역 키(messages의 intro.regions)
  id: "gwanghwamun";
  // 건물·길·물·땅 높이를 담은 지도 자료
  map: string;
  // 지도 위 매장 건물의 자리(m), 크기, 도는 각
  site: { x: number; z: number; scale: number; turn: number };
}

const GWANGHWAMUN: IntroRegion = {
  id: "gwanghwamun",
  map: "/intro/gwanghwamun.bin",
  site: { x: 128, z: 165, scale: 2.66, turn: 0 },
};
export const INTRO_REGIONS: readonly IntroRegion[] = [GWANGHWAMUN];

/** 저장된 이름에 맞는 지역. 없거나 사라진 지역이면 첫 지역 */
export function introRegion(id: string | null | undefined): IntroRegion {
  return INTRO_REGIONS.find((region) => region.id === id) ?? GWANGHWAMUN;
}
