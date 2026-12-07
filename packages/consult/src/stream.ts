/**
 * 답변을 단어 단위로 조금씩 내보내는 도구(타자 치듯 보이는 연출).
 * 실제 AI 서버가 글자를 흘려보내는 방식(스트리밍)을 흉내 낸 것이라, 나중에 진짜 스트림으로 바꿔도 화면 코드는 그대로다.
 */
/**
 * 글을 "단어 + 뒤따르는 공백" 조각으로 나눈다. 조각을 이어 붙이면 원문과 정확히 같다.
 * 정규식 `(?<=\s)(?=\S)`는 글자를 지우지 않고 "공백 바로 뒤, 글자 바로 앞" 자리만 찾는다(전후방 탐색).
 */
export function splitChunks(text: string): string[] {
  return text.split(/(?<=\s)(?=\S)/).filter((chunk) => chunk.length > 0);
}

export interface StreamReplyOptions {
  // 조각 사이 기다림(ms). 0이면 기다리지 않는다.
  delayMs?: number;
  // 중단 신호. 오면 더 내보내지 않고 끝낸다(화면을 떠났을 때).
  signal?: AbortSignal;
}

/**
 * ms만큼 기다리는 Promise. 중단 신호가 오면 남은 시간을 기다리지 않고 바로 끝난다.
 */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    // 이미 중단됐으면 기다릴 것도 없다.
    if (signal?.aborted) return resolve();
    // 끝내기: 타이머와 리스너를 모두 정리한 뒤 resolve(둘 중 먼저 온 쪽이 부른다).
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener("abort", done, { once: true });
  });
}

/** 답변 문장을 단어(공백 포함) 단위로 한 조각씩 흘려 보낸다. */
/**
 * 답변 문장을 조각씩 내보내는 비동기 제너레이터.
 * `async function*`은 `yield`로 값을 하나씩 내놓고, 쓰는 쪽은 `for await (const 조각 of streamReply(...))`로 받는다.
 * 값을 한꺼번에 만들지 않고 필요할 때마다 만들어 주는 함수라고 보면 된다.
 */
export async function* streamReply(
  text: string,
  { delayMs = 0, signal }: StreamReplyOptions = {},
): AsyncGenerator<string, void, void> {
  const chunks = splitChunks(text);
  // entries()는 [순번, 값] 짝을 준다. 첫 조각은 기다리지 않고 바로 내보낸다.
  for (const [index, chunk] of chunks.entries()) {
    // 기다리기 전과 후에 중단됐는지 본다.
    if (signal?.aborted) return;
    if (index > 0 && delayMs > 0) {
      await wait(delayMs, signal);
      if (signal?.aborted) return;
    }
    yield chunk;
  }
}
