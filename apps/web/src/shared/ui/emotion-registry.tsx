"use client";

import createCache, { type EmotionCache } from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { useServerInsertedHTML } from "next/navigation";
import { type ReactNode, useState } from "react";

/**
 * Emotion(Chakra UI의 스타일 엔진)이 서버에서 만든 CSS를 본문이 아니라 <head>로 보내는 장치.
 * 이렇게 하지 않으면 <style> 태그가 본문 중간에 섞여, 서버 HTML과 브라우저가 그린 결과가 달라지는
 * 하이드레이션 불일치(React 오류 #418)가 난다.
 */
export function EmotionRegistry({ children }: { children: ReactNode }) {
  // useState의 초기화 함수는 처음 한 번만 실행된다. 값을 바꿀 일은 없고 "렌더 사이에 같은 객체를 유지"하려고 쓴다.
  const [registry] = useState(() => {
    // Emotion이 만든 CSS를 모아 두는 캐시
    const cache: EmotionCache = createCache({ key: "css" });
    cache.compat = true;
    // cache.insert를 감싸서 "이번 렌더에서 새로 생긴 스타일 이름"을 따로 적어 둔다.
    const insert = cache.insert;
    let inserted: Array<{ name: string; global: boolean }> = [];
    cache.insert = (...args) => {
      const [selector, serialized] = args;
      // 처음 보는 이름만 적는다. selector가 비어 있으면 전역 스타일(globalCss)이다.
      if (cache.inserted[serialized.name] === undefined)
        inserted.push({ name: serialized.name, global: !selector });
      return insert(...args);
    };
    // 지금까지 모인 이름을 꺼내고 비운다(같은 스타일을 두 번 내보내지 않게).
    const flush = () => {
      const current = inserted;
      inserted = [];
      return current;
    };
    return { cache, flush };
  });

  // Next가 서버에서 HTML을 흘려보낼 때마다 불러 주는 훅. 여기서 돌려준 태그가 <head>에 들어간다.
  useServerInsertedHTML(() => {
    const names = registry.flush();
    if (names.length === 0) return null;
    let styles = "";
    const local: string[] = [];
    const globals: Array<{ name: string; style: string }> = [];
    // 전역 스타일은 이름마다 따로, 나머지는 한 <style>로 묶어 낸다(Emotion이 하이드레이션 때 찾는 형식).
    for (const { name, global } of names) {
      const style = registry.cache.inserted[name];
      if (typeof style !== "string") continue;
      if (global) globals.push({ name, style });
      else {
        styles += style;
        local.push(name);
      }
    }
    // data-emotion 속성으로 Emotion이 "이 스타일은 이미 있다"고 알아본다. 내용은 Emotion이 만든 CSS뿐이라 그대로 넣어도 안전하다.
    return (
      <>
        {globals.map(({ name, style }) => (
          <style
            key={name}
            data-emotion={`${registry.cache.key}-global ${name}`}
            dangerouslySetInnerHTML={{ __html: style }}
          />
        ))}
        {styles ? (
          <style
            data-emotion={`${registry.cache.key} ${local.join(" ")}`}
            dangerouslySetInnerHTML={{ __html: styles }}
          />
        ) : null}
      </>
    );
  });

  return <CacheProvider value={registry.cache}>{children}</CacheProvider>;
}
