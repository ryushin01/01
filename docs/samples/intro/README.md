# 01 새 인트로 견본

대표가 모양을 보고 고르기 위한 견본입니다. 쇼핑몰에는 아직 연결하지 않았고, 이 가지는 병합하지 않습니다.

## 장면 차례

원 0→100% → 해 질 녘 사막의 빛나는 문 → 구름 위 서울 → 광화문 일대 → 옥상 망원경 → 1층 입구 → 실내. 스크롤 하나로 앞뒤로 움직입니다.

![PC 폭에서 차례대로 찍은 열여덟 장면](images/pc.jpg)

![휴대폰 폭에서 찍은 일곱 장면](images/mobile.jpg)

## 고를 것

- **문에서 서울로 잇는 방법**: `?v=a`는 문 안으로 곧장 들어갑니다. `?v=b`는 레퍼런스처럼 문 위로 올라가며 내려다봅니다.
- **시간대**: 기본은 늦은 오후, `?look=sunset`은 노을입니다.

![앞의 셋은 내려다보며 잇는 방법, 마지막은 노을](images/other.jpg)

## 레퍼런스와 다른 점(본격 구현 때 맞출 것)

- 카메라·하늘·안개·빛·후처리 차례의 수치는 레퍼런스(lucerra.co) 값을 썼지만, 나란히 놓고 재는 대조는 아직 하지 않았습니다.
- 모래땅은 직접 만들어 레퍼런스보다 얼룩이 크고 둔덕이 붉습니다. 색 보정표(LUT)·마우스 물결·소리·불사조는 넣지 않았습니다.
- 높이 자료가 없는 건물은 넓이로 높이를 짐작했습니다. 경복궁은 건물 바닥 모양에 지붕만 얹었습니다.

## 띄우는 법

이 폴더에서 `three`를 찾을 수 있게 `node_modules`를 잇고 Vite로 엽니다.

```sh
ln -s ../../../apps/web/node_modules node_modules
bunx vite
```

## 출처

- 지도: © OpenStreetMap 기여자(ODbL). 지형 높이: AWS Terrain Tiles(Mapzen, 공개 자료). `bake.py`가 `public/gwanghwamun.bin`으로 구움(받은 원본은 저장소에 두지 않음)
- 건물: "Amelinco Office Building" by [adonis-dio](https://sketchfab.com/3d-models/amelinco-office-building-634313e81a78452d90d0c85850a6d896), CC BY 4.0. 옥상 설비를 지우고 1층 입구를 새로 만들어 붙임
- 망원경: "DP HW telescope" by [aleksankas](https://sketchfab.com/3d-models/dp-hw-telescope-63f7addbfc84470cb0376f4d199eb6e3), CC BY 4.0
