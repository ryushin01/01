# ADR-003: 이펙트는 React 19.3의 최신 API로 쓴다(`useEffectEvent`, ref 콜백, `<ViewTransition>`)

- 상태: 승인됨
- 작성일: 2026-12-08

## 배경

메인·쇼핑몰·이벤트 화면에는 "처음 한 번만 만들고 오래 도는" 코드가 많습니다(three.js 그리기 루프, 스크롤 연출, 마우스 추적). 이런 코드가 최신 값(지금 고른 지점, 스크롤 진행도, 화면 언어)을 읽게 하려고 지금까지 세 가지 방식을 섞어 썼습니다.

- 렌더 중에 ref에 값을 베껴 두기(`ref.current = value`): 렌더 중 ref 쓰기는 React 규칙에 어긋납니다.
- `useCallback`으로 함수를 고정해 의존성 배열에 넣기: 의존성이 늘면 이펙트가 다시 돌아 연결·장면을 새로 만듭니다.
- `useRef` + `useEffect`로 요소에 리스너를 붙였다 떼기: 요소 하나를 위한 코드가 세 군데로 흩어집니다.

## 결정

1. **이펙트 안에서 최신 값을 읽을 때는 `useEffectEvent`**를 씁니다. 타이머·리스너·그리기 루프가 부르는 함수를 Effect Event로 만들고 의존성 배열에는 넣지 않습니다.
2. **요소가 화면에 있는 동안만 필요한 일은 ref 콜백과 그 정리 함수**로 씁니다(React 19). 컴포넌트 밖의 함수로 두어 다시 만들어지지 않게 합니다. 예: `GridHover`의 `mountGrid`, `HomeCursor`의 `followMouse`, `HeroChat`의 `makeMovable`.
3. **브라우저 조건(미디어 쿼리)은 `useSyncExternalStore`**로 읽습니다(`shared/lib`의 `useMediaQuery`, `useReducedMotion`).
4. **리스너는 `AbortController`의 `signal`에 묶어** 정리할 때 `abort()` 한 번으로 뗍니다.
5. **화면 사이에 이어지는 요소는 `<ViewTransition name>`**으로 씁니다. 지금은 상품 카드와 상세의 그림(`productImageTransitionName`)입니다. 이름이 한 화면에서 겹치지 않게 하고(`ProductCard`의 `morph`), 동작 줄이기에서는 전환을 끕니다(`shared/ui/theme.ts`).

## 검토한 대안

- React Compiler로 메모이제이션을 맡기기: 빌드 설정을 바꿔야 하고, 위 문제(이펙트가 최신 값을 읽는 방법)는 풀어 주지 않습니다.
- 애니메이션·제스처 라이브러리 도입: 번들 예산(680 kB) 때문에 넣지 않습니다.
- 화면 전체를 `<ViewTransition>`으로 감싸 모든 이동을 겹쳐 바꾸기: 폼 제출 같은 전환에도 화면 전체가 움직이고, 3D 캔버스 화면에서 비용이 큽니다. 이어지는 요소가 분명한 곳에만 씁니다.

## 결과와 주의

- 렌더 중 ref 쓰기와 `useCallback` 고정이 사라졌고, 요소 하나의 동작이 함수 하나에 모였습니다.
- Effect Event는 이펙트(와 이펙트가 건 타이머·리스너) 안에서만 부릅니다. 클릭 핸들러에는 평범한 함수를 쓰고, 이펙트용으로 따로 감쌉니다(`court-zero-intro.tsx`의 `finish`와 `onEscape`).
- `<ViewTransition>`은 전환을 지원하지 않는 브라우저에서 그냥 바로 바뀝니다. 기능이 달라지지 않게 장식으로만 씁니다.
- 새 코드도 이 방식을 따릅니다([DEVELOPMENT.md](../DEVELOPMENT.md)의 "React 최신 API").
