/**
 * 교체용 glTF 모델 폴더(apps/web/public/3d)를 훑어 "자리 이름 → 주소" 목록을 만든다(서버·빌드 전용).
 * 서버 컴포넌트가 렌더할 때 부르므로 개발 서버는 요청마다, 정적 빌드는 빌드할 때 폴더를 다시 읽는다.
 * 그래서 목록을 손으로 적지 않아도 파일을 넣기만 하면 잡힌다. 사용법은 docs/3D_MODELS.md.
 */
import { readdirSync, statSync } from "node:fs";

/** 자리 이름(예: "shop-planet") → 모델 주소(예: "/3d/shop-planet.glb?v=…") */
export type ModelFiles = Partial<Record<string, string>>;

// 자리 이름은 소문자·숫자·하이픈만, 확장자는 .glb·.gltf(대소문자 무관)
const MODEL_FILE = /^([a-z0-9-]+)\.(glb|gltf)$/i;

/**
 * dir 안의 .glb·.gltf 파일을 찾는다. 폴더가 없으면 빈 목록(모든 자리가 기본 표현).
 * 같은 자리에 둘 다 있으면 한 파일로 끝나는 .glb를 고른다.
 */
export function findModelFiles(dir: string): ModelFiles {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return {};
  }
  const files: ModelFiles = {};
  // 정렬해 두면 .glb가 .gltf보다 앞에 와서 먼저 잡힌다.
  for (const name of names.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))) {
    const match = MODEL_FILE.exec(name);
    // 자리 이름은 대소문자를 가리지 않는다(Shop-Planet.glb도 shop-planet 자리).
    const slot = match?.[1]?.toLowerCase();
    if (!slot || files[slot]) continue;
    // 같은 이름으로 바꿔 넣어도 브라우저·CDN 캐시에 옛 모델이 남지 않게 수정 시각을 주소에 붙인다.
    const version = Math.round(statSync(`${dir}/${name}`).mtimeMs);
    files[slot] = `/3d/${encodeURIComponent(name)}?v=${version}`;
  }
  return files;
}
