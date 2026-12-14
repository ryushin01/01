/**
 * Valtio 스토어를 localStorage의 키 하나와 맞춰 두는 공용 코드. 장바구니와 slug 목록(찜·최근 본 상품)이 함께 쓴다.
 * 저장값 읽기 → 변경을 바로 저장 → 다른 탭이 바꾸면 다시 읽기, 세 가지를 한곳에서 한다.
 */
import { subscribe } from "valtio";

export interface StorageSyncOptions {
  // localStorage 키
  key: string;
  // 저장된 글자(없으면 null)를 검사해 스토어에 넣는다. 던지면 null로 한 번 더 불러 빈 값으로 둔다.
  load: (raw: string | null) => void;
  // 지금 스토어 값을 저장할 글자로 만든다.
  dump: () => string;
}

/**
 * 돌려주는 start()는 브라우저에서 처음 한 번만 동작한다(서버 렌더에서는 아무 일도 하지 않음).
 */
export function createStorageSync(state: object, { key, load, dump }: StorageSyncOptions) {
  let started = false;
  // 저장값을 스토어에 넣는 동안에는 그 변경을 다시 저장하지 않는다.
  let syncing = false;

  function read(): void {
    syncing = true;
    try {
      load(window.localStorage.getItem(key));
    } catch {
      // JSON이 깨졌거나 저장소가 막혀 있으면 빈 값
      load(null);
    }
    syncing = false;
  }

  return function start(): void {
    if (started || typeof window === "undefined") return;
    started = true;
    read();
    // 세 번째 인자 true(notifyInSync): 변경 즉시(동기) 저장해 페이지 이동 직전의 변경도 남는다.
    subscribe(
      state,
      () => {
        if (syncing) return;
        try {
          window.localStorage.setItem(key, dump());
        } catch {
          // 저장소가 막혀 있어도(사생활 보호 모드 등) 이번 화면에서는 동작한다.
        }
      },
      true,
    );
    // storage 이벤트는 다른 탭이 저장소를 바꿨을 때 온다. 다시 읽어 탭끼리 맞춘다.
    window.addEventListener("storage", (event) => {
      if (event.key === key) read();
    });
  };
}
