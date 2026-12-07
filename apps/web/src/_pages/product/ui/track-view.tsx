"use client";

/**
 * 상품 상세 화면에 두는 "봤음" 기록기. 화면에는 아무것도 그리지 않는다.
 */
import { useEffect } from "react";
import { recentActions } from "../model/recent";

export function TrackView({ slug }: { slug: string }) {
  // 브라우저 저장소는 화면이 붙은 뒤에만 쓸 수 있으므로 이펙트에서 기록한다. 다른 상품으로 넘어가면(slug가 바뀌면) 다시 기록한다.
  useEffect(() => {
    recentActions.view(slug);
  }, [slug]);
  return null;
}
