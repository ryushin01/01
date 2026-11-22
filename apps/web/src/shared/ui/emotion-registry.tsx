"use client";

import createCache, { type EmotionCache } from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { useServerInsertedHTML } from "next/navigation";
import { type ReactNode, useState } from "react";

/**
 * Emotion(Chakra의 스타일 엔진)이 서버에서 만든 스타일을 본문 대신 <head>로 보낸다.
 * 이렇게 하지 않으면 <style>이 본문에 섞여 하이드레이션 불일치(React #418)가 난다.
 */
export function EmotionRegistry({ children }: { children: ReactNode }) {
  const [registry] = useState(() => {
    const cache: EmotionCache = createCache({ key: "css" });
    cache.compat = true;
    const insert = cache.insert;
    let inserted: Array<{ name: string; global: boolean }> = [];
    cache.insert = (...args) => {
      const [selector, serialized] = args;
      if (cache.inserted[serialized.name] === undefined)
        inserted.push({ name: serialized.name, global: !selector });
      return insert(...args);
    };
    const flush = () => {
      const current = inserted;
      inserted = [];
      return current;
    };
    return { cache, flush };
  });

  useServerInsertedHTML(() => {
    const names = registry.flush();
    if (names.length === 0) return null;
    let styles = "";
    const local: string[] = [];
    const globals: Array<{ name: string; style: string }> = [];
    for (const { name, global } of names) {
      const style = registry.cache.inserted[name];
      if (typeof style !== "string") continue;
      if (global) globals.push({ name, style });
      else {
        styles += style;
        local.push(name);
      }
    }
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
