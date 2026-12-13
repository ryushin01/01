/**
 * three.js 도우미의 서버 전용 공개 API. 파일 시스템을 읽으므로 클라이언트 컴포넌트에서 가져오면 빌드가 실패한다("server-only").
 */
import "server-only";
import { join } from "node:path";
import { findModelFiles, type ModelFiles } from "./model-files";

/** apps/web/public/3d의 교체용 glTF 모델 목록(서버 컴포넌트가 읽어 3D 화면에 넘긴다) */
export function readModelFiles(): ModelFiles {
  // next dev·next build 모두 apps/web에서 돌므로 작업 폴더 기준으로 public/3d를 찾는다.
  return findModelFiles(join(process.cwd(), "public", "3d"));
}
