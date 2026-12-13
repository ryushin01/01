# 3D 모델 교체(glTF)

쇼핑몰·이벤트 화면의 행성은 기본적으로 셰이더로 그린 절차적 구입니다. `apps/web/public/3d/` 폴더에 glTF 모델을 정해진 이름으로 넣기만 하면 그 행성 자리에 모델이 그려집니다. 목록을 손으로 등록할 필요는 없습니다.

## 교체할 수 있는 자리

| 파일 이름(확장자 앞)                                                                                      | 화면                                   | 기본 반지름(three.js 단위)         | 움직임                                                 |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------- | ------------------------------------------------------ |
| `shop-planet`                                                                                             | 쇼핑몰 `/shop` 첫 화면 큰 행성         | 1.6                                | z축 0.35rad 기울기, y축 천천히 자전                    |
| `event-home`                                                                                              | 이벤트 `/event` 첫 화면 아래 원반 행성 | 3.4                                | y축 자전, 스크롤하면 아래로 빠짐                       |
| `event-sunglasses` · `event-suits` · `event-ties` · `event-bracelets` · `event-rings` · `event-necklaces` | 이벤트 행성 지도의 카테고리 행성       | 0.7 · 0.8 · 0.6 · 0.6 · 0.55 · 0.5 | y축 자전, 지도가 열리며 커짐, 마우스를 올리면 12% 커짐 |

- 예: `apps/web/public/3d/shop-planet.glb`, `apps/web/public/3d/event-rings.gltf`
- 이름은 소문자·숫자·하이픈(대문자로 적어도 소문자로 읽음). 위 표에 없는 이름은 무시합니다.
- 쇼핑몰 아래쪽 지형 지도와 별은 교체 대상이 아닙니다.

## 지원 형식과 대체 동작

- `.glb`(한 파일, 권장)와 `.gltf`(JSON) 모두 됩니다. 같은 자리에 둘 다 있으면 `.glb`를 씁니다.
- `.gltf`가 바깥 `.bin`·텍스처를 가리키면 그 파일들을 `.gltf`와 같은 폴더(`public/3d/`)에 적힌 이름 그대로 둡니다. 파일 이름이 다른 모델과 겹치지 않게 하려면 `.glb`로 묶는 것이 안전합니다.
- 압축: meshopt 압축(`EXT_meshopt_compression`)은 됩니다(해제기가 JS 번들 안에 있어 오프라인에서도 동작). Draco(`KHR_draco_mesh_compression`)와 KTX2/Basis 텍스처는 해제기 파일이 따로 필요해 지원하지 않습니다.
- 모델이 없으면 기본 절차적 행성을 그립니다. 파일이 망가졌거나 받지 못하면 개발자 도구 콘솔에 `[3d] … 모델을 불러오지 못해 기본 표현을 씁니다.` 경고를 남기고 기본 행성을 그대로 둡니다. 모델은 같은 사이트의 정적 파일이라 오프라인 데모에서도 그대로 뜹니다.
- WebGL이 없거나 3D를 숨기는 경우(목록 대체)는 지금과 같습니다. 모델은 장식이라 보조기기에는 숨겨집니다.

## 적용 절차

1. 모델 파일을 `apps/web/public/3d/<자리 이름>.glb`로 넣습니다.
2. 개발 중: `bun run dev:web`이 켜져 있으면 해당 화면을 새로 고치기만 하면 됩니다(서버 컴포넌트가 요청마다 폴더를 다시 읽음).
3. 정적 결과 확인: `bun run build` → `bun run preview`(빌드할 때 폴더를 읽어 HTML에 주소를 넣으므로, 파일을 바꾼 뒤에는 다시 빌드해야 합니다).
4. 출처를 아래 "출처 기록"에 적고 브랜치·PR로 커밋합니다. `main`에 병합되면 Cloudflare Pages로 자동 배포됩니다.

- 주소에는 파일 수정 시각(`?v=…`)이 붙어, 같은 이름으로 바꿔 넣어도 브라우저·CDN에 옛 모델이 남지 않습니다.
- 배포 주의: Cloudflare Pages는 파일 하나가 25 MiB를 넘으면 올리지 못합니다. 3D 성능 기준(`apps/web/e2e/perf-budgets.json`, LCP·최소 프레임)은 낮추지 않으므로 무거운 모델은 E2E `perf`에서 걸릴 수 있습니다.

## 크기·방향·위치 맞춤

- 크기·위치는 자동으로 맞춥니다. 모델을 감싸는 상자의 가운데를 원점으로 옮기고, 그 상자의 대각선 절반이 위 표의 기본 반지름이 되게 줄이거나 늘립니다. 그래서 원래 단위(cm·m)나 원점 위치는 상관없습니다.
- 방향은 glTF 표준(+Y 위, +Z 앞 = 카메라 쪽)을 따릅니다. 기본 행성의 기울기·자전이 모델에도 그대로 걸립니다. 방향이 틀어져 보이면 Blender에서 회전을 적용(Apply → Rotation)한 뒤 다시 내보냅니다.
- 조명: 모델을 넣으면 장면에 주변광과 왼쪽 위 앞의 방향광을 한 번 더합니다(PBR 재질이 검게 보이지 않게). 기본 행성 셰이더는 이 빛의 영향을 받지 않습니다.
- 애니메이션 클립은 재생하지 않습니다(정지 모델로 그림). 마우스를 올렸을 때 대기가 밝아지는 효과는 셰이더 전용이라 모델에서는 크기만 커집니다.

## 용량 기준과 압축

- 권장: 자리 하나당 2 MB 이하, 삼각형 5만 개 이하, 텍스처 1024px 이하(이벤트 카테고리 행성은 화면에서 작으므로 512px면 충분).
- 줄이는 방법(로컬에서 한 번만, 저장소 의존성 아님):

```bash
npx @gltf-transform/cli optimize 원본.glb apps/web/public/3d/shop-planet.glb \
  --compress meshopt --texture-compress webp --texture-size 1024
```

- `--compress draco`는 쓰지 않습니다(지원하지 않음). 결과를 https://gltf-viewer.donmccurdy.com/ 에서 열어 보거나 개발 서버에서 확인합니다.

## 출처 기록

- 새 모델은 직접 만들었거나 퍼블릭 도메인·CC0(또는 사용 허락을 받은 것)만 씁니다. 실존 브랜드의 상표·제품 모양은 쓰지 않습니다(`AGENTS.md` 8절).
- 넣은 모델은 README의 "출처(서드파티 고지)" 표에 한 줄(자료·저작자·라이선스·쓰는 곳 `apps/web/public/3d/<파일>`)을 더합니다. CC BY처럼 저작자 표시가 필요한 라이선스면 원본 주소도 적습니다.

## 코드 위치

- 폴더 읽기: `apps/web/src/shared/lib/three/model-files.ts`(`findModelFiles`), 서버 전용 공개 API `index.server.ts`의 `readModelFiles()`
- 모델 붙이기: `apps/web/src/shared/lib/three/gltf-model.ts`(`attachModel`, `fitModel`). GLTFLoader·meshopt 해제기는 모델이 있을 때만 따로 받는 조각입니다.
- 쓰는 곳: `_pages/shop/ui/shop-hero.tsx` → `hero-planet.tsx`, `_pages/event/ui/event-page.tsx` → `event-planets.tsx`
- 새 자리를 더하려면: 서버 컴포넌트에서 `readModelFiles()["<이름>"]`를 넘기고, 클라이언트에서 그 메시를 `attachModel({ target, scene, url, radius })`에 넘긴 뒤 정리 함수에서 `cancel()`을 부릅니다. 이 문서의 표에 이름을 더합니다.
