// 번들 예산. 선글라스 가상 착용(TensorFlow.js·BlazeFace)은 착용 버튼을 누른 뒤에만 받으므로
// 전체 예산에서 빼고 따로 잰다. 빌드마다 조각 이름이 바뀌어, 모델 주소가 든 조각과
// 그 조각이 동적으로 부르는 조각을 찾아 묶는다.
import { readdirSync, readFileSync } from "node:fs";

// 정적 데모 빌드(out/)의 한국어판 조각. 영어판(out/en)은 같은 코드를 한 벌 더 낸 것이라 세지 않는다.
const DIR = "out/_next/static/chunks";
const read = (name) => readFileSync(`${DIR}/${name}`, "utf8");
const chunks = (() => {
  try {
    return readdirSync(DIR).filter((name) => name.endsWith(".js"));
  } catch {
    return [];
  }
})();
const entry = chunks.find((name) => read(name).includes("/models/blazeface/model.json"));
const tryOn = entry
  ? [entry, ...new Set(read(entry).match(/(?<=static\/chunks\/)[\w-]+\.js/g) ?? [])]
  : [];

// 인트로 3D(three.js WebGPU판과 장면)는 첫 방문에만, 그릴 수 있는 기기에서만 받으므로 따로 잰다.
const intro = chunks.filter((name) => read(name).includes("/intro/store.glb"));

export default [
  {
    name: "클라이언트 JS 전체(brotli, 가상 착용·인트로 3D 조각 제외)",
    path: [`${DIR}/**/*.js`, ...[...tryOn, ...intro].map((name) => `!${DIR}/${name}`)],
    // 1.9.0에서 665 → 680 kB(사용자 결정). 검색·찜·주문 취소·관리 기능을 더하며 앱 코드에서 줄일 곳을 먼저 짜낸 뒤 올렸다.
    // 이 수치에는 옛 브라우저만 받는 Next.js의 noModule 폴리필(약 35 kB)도 들어 있다.
    limit: "680 kB",
  },
  {
    name: "선글라스 가상 착용(TensorFlow.js·BlazeFace 조각, 버튼을 누른 뒤에만)",
    path: tryOn.map((name) => `${DIR}/${name}`),
    limit: "145 kB",
  },
  {
    name: "인트로 3D(three.js WebGPU판·장면 조각, 첫 방문에만)",
    path: intro.map((name) => `${DIR}/${name}`),
    limit: "320 kB",
  },
  {
    name: "인트로 자료(지형·지도·우주복·그림 원본, 첫 방문에만)",
    path: "out/intro/*",
    brotli: false,
    limit: "5.4 MB",
  },
  {
    name: "글꼴·정적 미디어 전체(원본)",
    path: "out/_next/static/media/*",
    brotli: false,
    limit: "2.3 MB",
  },
];
