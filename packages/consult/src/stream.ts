/** 글자 사이 공백을 단어 뒤에 붙여 나눈다. 이어 붙이면 원문과 같다. */
export function splitChunks(text: string): string[] {
  return text.split(/(?<=\s)(?=\S)/).filter((chunk) => chunk.length > 0);
}

export interface StreamReplyOptions {
  /** 청크 사이 기다림(ms). 0이면 기다리지 않는다. */
  delayMs?: number;
  /** 중단 신호. 오면 더 내보내지 않고 끝낸다. */
  signal?: AbortSignal;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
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
export async function* streamReply(
  text: string,
  { delayMs = 0, signal }: StreamReplyOptions = {},
): AsyncGenerator<string, void, void> {
  const chunks = splitChunks(text);
  for (const [index, chunk] of chunks.entries()) {
    if (signal?.aborted) return;
    if (index > 0 && delayMs > 0) {
      await wait(delayMs, signal);
      if (signal?.aborted) return;
    }
    yield chunk;
  }
}
