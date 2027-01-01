# 01 새 인트로 견본

대표가 모양을 보고 고르기 위한 견본입니다. 쇼핑몰에는 아직 연결하지 않았고, 이 가지는 병합하지 않습니다.

## 장면 차례

3 · 2 · 1과 원 0→100% → 달에 선 우주인이 지구를 바라봄 → 지구로 다가가 구름 속으로 → 구름 위 서울 → 광화문 일대 → 옥상 망원경 → 1층 입구 → 실내. 스크롤 하나로 앞뒤로 움직입니다.

로딩의 원(0)은 그대로 지구의 테두리에 겹치고, 마지막 숫자 1의 막대 자리에 우주인이 서서 첫 장면이 "01"이 됩니다.

![달에 선 흰 우주인이 지구를 바라보는 첫 장면](images/first.jpg)

![PC 폭에서 차례대로 찍은 열여덟 장면](images/pc.jpg)

![휴대폰 폭에서 찍은 여덟 장면](images/mobile.jpg)

## 대표 결정(2027-01-01~02)

- 사막의 빛나는 문은 빼고 달 표면의 우주인으로 시작
- 로딩에 숫자 카운트다운
- 우주복은 보통 모양의 흰색, 너무 뚱뚱하지 않게. 등짐 위쪽(기관 마크가 붙는 자리)과 왼쪽 어깨에 태극기

## 본격 구현 때 할 것

- 광화문 일대 건물의 창문과 빛을 더 사실적으로. 경복궁은 지금 바닥 모양에 지붕만 얹음
- 용량 줄이기: 달 장면 자료가 지금 약 5.7MB(구름 1.9MB, 우주복 1.9MB)
- 소리, 건너뛰기와 두 번째 방문의 짧은 인트로, 움직임 줄이기

## 띄우는 법

이 폴더에서 `three`를 찾을 수 있게 `node_modules`를 잇고 Vite로 엽니다.

```sh
ln -s ../../../apps/web/node_modules node_modules
bunx vite
```

## 출처

- 달 지형: NASA 3D Resources의 아폴로 15호 착륙지(해들리 평원), 높이를 그대로 쓰고 가까운 땅의 분화구·바위는 만듦
- 우주복: NASA 3D Resources의 Extravehicular Mobility Unit에서 제트 배낭을 떼고 표시를 지움
- 지구: NASA Blue Marble(땅), 구름은 Solar System Scope(CC BY 4.0), 밤의 불빛은 NASA Black Marble
- 태극기: 국기 규격대로 그린 SVG

- 지도: © OpenStreetMap 기여자(ODbL). 지형 높이: AWS Terrain Tiles(Mapzen, 공개 자료). `bake.py`가 `public/gwanghwamun.bin`으로 구움(받은 원본은 저장소에 두지 않음)
- 건물: "Amelinco Office Building" by [adonis-dio](https://sketchfab.com/3d-models/amelinco-office-building-634313e81a78452d90d0c85850a6d896), CC BY 4.0. 옥상 설비를 지우고 1층 입구를 새로 만들어 붙임
- 망원경: "DP HW telescope" by [aleksankas](https://sketchfab.com/3d-models/dp-hw-telescope-63f7addbfc84470cb0376f4d199eb6e3), CC BY 4.0
