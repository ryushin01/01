/**
 * 어느 라우트에도 맞지 않는 주소의 404 화면.
 * `(site)` 묶음 밖에서 불리므로 머리글·바닥글이 있는 쇼핑몰 틀(SiteLayout)을 여기서 직접 감싼다.
 */
import { SiteLayout } from "@/_app";
import { NotFoundPage } from "@/_pages/not-found";

export default function NotFound() {
  return (
    <SiteLayout>
      <NotFoundPage />
    </SiteLayout>
  );
}
